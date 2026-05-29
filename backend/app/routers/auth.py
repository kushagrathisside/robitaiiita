import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import select

from app.audit import log_action
from app.config import settings
from app.database import get_db
from app.dependencies import (
    DB, ActiveUser, create_access_token, hash_password, verify_password
)
from app.email import send_password_reset
from app.limiter import limiter
from app.models.password_reset_token import PasswordResetToken
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth import Token
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])

_COOKIE = "refresh_token"
_COOKIE_MAX_AGE = settings.refresh_token_expire_days * 86_400
_RESET_TOKEN_TTL_HOURS = 1


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _set_refresh_cookie(response: Response, raw_token: str) -> None:
    response.set_cookie(
        key=_COOKIE, value=raw_token, httponly=True,
        secure=settings.cookie_secure,
        samesite="strict", max_age=_COOKIE_MAX_AGE, path="/api/auth",
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(key=_COOKIE, path="/api/auth")


async def _create_refresh_token(db, user_id: str, request: Request) -> str:
    raw = str(uuid.uuid4())
    row = RefreshToken(
        id=str(uuid.uuid4()),
        user_id=user_id,
        token_hash=_hash(raw),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_expire_days),
        user_agent=(request.headers.get("user-agent") or "")[:512],
        ip_address=request.client.host if request.client else None,
    )
    db.add(row)
    await db.commit()
    return raw


async def _revoke_all_refresh_tokens(db, user_id: str) -> None:
    """Revoke every active refresh token for a user (force re-login on all devices)."""
    result = await db.execute(
        select(RefreshToken).where(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at == None,  # noqa: E711
        )
    )
    now = datetime.now(timezone.utc)
    for row in result.scalars().all():
        row.revoked_at = now


def _assert_local_auth(user: User) -> None:
    """Raise 403 if the account's credentials are managed by an external provider."""
    if user.auth_provider != "local":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            detail=f"Password is managed by {user.auth_provider.upper()}. "
                   "Use your institutional login to change it.",
        )


# ── Login / Session ───────────────────────────────────────────────────────────

@router.post("/login", response_model=Token)
@limiter.limit("5/minute")
async def login(
    request: Request,
    response: Response,
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: DB,
):
    result = await db.execute(select(User).where(User.email == form.username, User.is_active == True))
    user = result.scalar_one_or_none()

    # ERP accounts: reject local password auth and tell user why
    if user and user.auth_provider != "local":
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail=f"This account uses {user.auth_provider.upper()} authentication. "
                   "Please use the institutional login.",
        )

    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    raw_refresh = await _create_refresh_token(db, user.id, request)
    _set_refresh_cookie(response, raw_refresh)
    return Token(access_token=create_access_token(user.id))


@router.post("/refresh", response_model=Token)
async def refresh(
    request: Request,
    response: Response,
    db: DB,
    refresh_token: Annotated[str | None, Cookie(alias=_COOKIE)] = None,
):
    if not refresh_token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="No refresh token")
    token_hash = _hash(refresh_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    row = result.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if not row or row.revoked_at is not None or row.expires_at < now:
        _clear_refresh_cookie(response)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired refresh token")
    row.revoked_at = now
    await db.commit()
    user = await db.get(User, row.user_id)
    if not user or not user.is_active:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, detail="Account disabled")
    new_raw = await _create_refresh_token(db, user.id, request)
    _set_refresh_cookie(response, new_raw)
    return Token(access_token=create_access_token(user.id))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    response: Response,
    db: DB,
    refresh_token: Annotated[str | None, Cookie(alias=_COOKIE)] = None,
):
    if refresh_token:
        token_hash = _hash(refresh_token)
        result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
        row = result.scalar_one_or_none()
        if row:
            row.revoked_at = datetime.now(timezone.utc)
            await db.commit()
    _clear_refresh_cookie(response)


@router.get("/me", response_model=UserOut)
async def get_me(current_user: ActiveUser):
    return current_user


# ── Password management (local accounts only) ─────────────────────────────────

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    body: ChangePasswordRequest,
    db: DB,
    current_user: ActiveUser,
):
    _assert_local_auth(current_user)
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    if len(body.new_password) < 8:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Password must be at least 8 characters")
    current_user.hashed_password = hash_password(body.new_password)
    # Revoke all OTHER refresh tokens so other devices are forced to re-login
    await _revoke_all_refresh_tokens(db, current_user.id)
    await log_action(db, actor_id=current_user.id, actor_name=current_user.name,
                     action="auth.change_password", target_type="user", target_id=current_user.id, detail={})
    await db.commit()


class ForgotPasswordRequest(BaseModel):
    email: str


@router.post("/forgot-password", status_code=status.HTTP_204_NO_CONTENT)
@limiter.limit("3/minute")
async def forgot_password(request: Request, body: ForgotPasswordRequest, db: DB):
    # Always return 204 regardless — don't leak whether the email exists
    result = await db.execute(
        select(User).where(User.email == body.email, User.is_active == True)
    )
    user = result.scalar_one_or_none()
    if not user or user.auth_provider != "local":
        return   # silent — non-local accounts can't reset via this flow

    # Invalidate any existing unused tokens for this user
    existing = await db.execute(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at == None,  # noqa: E711
        )
    )
    now = datetime.now(timezone.utc)
    for row in existing.scalars().all():
        row.used_at = now   # mark as consumed so it can't be used

    raw_token = secrets.token_urlsafe(48)
    reset_token = PasswordResetToken(
        id=str(uuid.uuid4()),
        user_id=user.id,
        token_hash=_hash(raw_token),
        expires_at=now + timedelta(hours=_RESET_TOKEN_TTL_HOURS),
    )
    db.add(reset_token)
    await db.commit()

    # Build reset URL — frontend handles /reset-password?token=<raw>
    reset_url = f"{settings.frontend_base_url}/reset-password?token={raw_token}"
    await send_password_reset(user.email, reset_url, user.name)


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


@router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT)
async def reset_password(body: ResetPasswordRequest, db: DB):
    if len(body.new_password) < 8:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Password must be at least 8 characters")

    token_hash = _hash(body.token)
    result = await db.execute(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
    )
    reset_token = result.scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if (
        not reset_token
        or reset_token.used_at is not None
        or reset_token.expires_at < now
    ):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")

    user = await db.get(User, reset_token.user_id)
    if not user or not user.is_active:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Account not found")

    user.hashed_password = hash_password(body.new_password)
    reset_token.used_at = now
    await _revoke_all_refresh_tokens(db, user.id)
    await log_action(db, actor_id=user.id, actor_name=user.name,
                     action="auth.reset_password", target_type="user", target_id=user.id, detail={})
    await db.commit()
