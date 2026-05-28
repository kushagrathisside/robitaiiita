import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select

from app.audit import log_action
from app.config import settings
from app.database import get_db
from app.dependencies import (
    DB, ActiveUser, create_access_token, verify_password
)
from app.limiter import limiter
from app.models.refresh_token import RefreshToken
from app.models.user import User
from app.schemas.auth import Token
from app.schemas.user import UserOut

router = APIRouter(prefix="/api/auth", tags=["auth"])

_COOKIE = "refresh_token"
_COOKIE_MAX_AGE = settings.refresh_token_expire_days * 86_400


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _set_refresh_cookie(response: Response, raw_token: str) -> None:
    response.set_cookie(
        key=_COOKIE,
        value=raw_token,
        httponly=True,
        secure=True,
        samesite="strict",
        max_age=_COOKIE_MAX_AGE,
        path="/api/auth",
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


@router.post("/login", response_model=Token)
@limiter.limit("5/minute")
async def login(
    request: Request,   # required by slowapi
    response: Response,
    form: Annotated[OAuth2PasswordRequestForm, Depends()],
    db: DB,
):
    result = await db.execute(select(User).where(User.email == form.username, User.is_active == True))
    user = result.scalar_one_or_none()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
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

    # Revoke old token (rotation — each refresh issues a new one)
    row.revoked_at = now
    await db.commit()

    # Check user still active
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
