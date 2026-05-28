from pydantic import BaseModel, EmailStr


class Token(BaseModel):
    """Returned by /login and /refresh (access token only; refresh token is in the cookie)."""
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: str  # user id


class LoginForm(BaseModel):
    username: EmailStr
    password: str
