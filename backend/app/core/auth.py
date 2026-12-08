from uuid import UUID

from jose import JWTError, jwt

from app.core.config import settings


def verify_supabase_jwt(token: str) -> UUID:
    if not settings.supabase_jwt_secret:
        raise JWTError("Supabase JWT secret is not configured")

    payload = jwt.decode(
        token,
        settings.supabase_jwt_secret,
        algorithms=["HS256"],
        audience="authenticated",
        issuer=f"{settings.supabase_url}/auth/v1" if settings.supabase_url else None,
    )
    subject = payload.get("sub")
    if not subject:
        raise JWTError("Token has no subject")
    return UUID(subject)
