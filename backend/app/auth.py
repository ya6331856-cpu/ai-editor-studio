import hashlib
import hmac
import os
import time

from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/auth", tags=["Studio access"])
SESSION_COOKIE = "studio_session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 7


class LoginRequest(BaseModel):
    password: str = Field(min_length=1, max_length=256)


def auth_enabled() -> bool:
    configured = bool(os.getenv("STUDIO_ACCESS_PASSWORD", "").strip())
    production = os.getenv("APP_ENV", "development").strip().lower() == "production"
    # Fail closed: production deployments must configure the owner password.
    return configured or production


def _secret() -> str:
    return os.getenv("STUDIO_SESSION_SECRET", "").strip()


def _cookie_secure() -> bool:
    configured = os.getenv("STUDIO_COOKIE_SECURE", "").strip().lower()
    if configured:
        return configured in {"1", "true", "yes"}
    return os.getenv("WEB_APP_URL", "").startswith("https://")


def is_authenticated(cookie_value: str | None) -> bool:
    if not auth_enabled():
        return True
    secret = _secret()
    if not secret or not cookie_value:
        return False
    try:
        expiry_text, signature = cookie_value.split(".", 1)
        expiry = int(expiry_text)
    except (ValueError, TypeError):
        return False
    if expiry < int(time.time()) or expiry > int(time.time()) + SESSION_TTL_SECONDS + 60:
        return False
    expected = hmac.new(secret.encode("utf-8"), expiry_text.encode("utf-8"), hashlib.sha256).hexdigest()
    return hmac.compare_digest(signature, expected)


def _create_session() -> str:
    secret = _secret()
    if len(secret) < 32:
        raise HTTPException(status_code=503, detail="Set STUDIO_SESSION_SECRET to a random value of at least 32 characters.")
    expiry_text = str(int(time.time()) + SESSION_TTL_SECONDS)
    signature = hmac.new(secret.encode("utf-8"), expiry_text.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{expiry_text}.{signature}"


@router.get("/status")
def auth_status(request: Request):
    enabled = auth_enabled()
    return {
        "password_required": enabled,
        "authenticated": is_authenticated(request.cookies.get(SESSION_COOKIE)),
    }


@router.post("/login")
def login(payload: LoginRequest, response: Response):
    if not auth_enabled():
        return {"authenticated": True, "password_required": False}
    configured_password = os.getenv("STUDIO_ACCESS_PASSWORD", "")
    if not configured_password.strip():
        raise HTTPException(status_code=503, detail="Set STUDIO_ACCESS_PASSWORD before using this production studio.")
    if not hmac.compare_digest(payload.password, configured_password):
        raise HTTPException(status_code=401, detail="Incorrect studio password.")
    session = _create_session()
    secure = _cookie_secure()
    response.set_cookie(
        key=SESSION_COOKIE,
        value=session,
        max_age=SESSION_TTL_SECONDS,
        httponly=True,
        secure=secure,
        samesite="none" if secure else "lax",
        path="/",
    )
    return {"authenticated": True, "password_required": True}


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(
        key=SESSION_COOKIE,
        httponly=True,
        secure=_cookie_secure(),
        samesite="none" if _cookie_secure() else "lax",
        path="/",
    )
    return {"authenticated": False}
