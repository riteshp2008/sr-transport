import asyncio
import time
from typing import Any
from uuid import UUID

import httpx
from jose import JWTError, jwt

from app.core.config import settings

_JWKS_CACHE_TTL_SECONDS = 300
_JWKS_REFRESH_COOLDOWN_SECONDS = 30
_jwks_cache: tuple[str, float, float, list[dict[str, Any]]] | None = None
_jwks_lock = asyncio.Lock()


class SupabaseJWKSUnavailable(RuntimeError):
    pass


async def _load_jwks(*, force_refresh: bool = False) -> list[dict[str, Any]]:
    global _jwks_cache

    supabase_url = settings.supabase_url.rstrip("/")
    if not supabase_url:
        raise SupabaseJWKSUnavailable("Supabase URL is not configured")

    now = time.monotonic()
    if _jwks_cache is not None:
        cached_url, fetched_at, expires_at, keys = _jwks_cache
        if (
            cached_url == supabase_url
            and now < expires_at
            and (not force_refresh or now - fetched_at < _JWKS_REFRESH_COOLDOWN_SECONDS)
        ):
            return keys

    async with _jwks_lock:
        now = time.monotonic()
        if _jwks_cache is not None:
            cached_url, fetched_at, expires_at, keys = _jwks_cache
            if (
                cached_url == supabase_url
                and now < expires_at
                and (not force_refresh or now - fetched_at < _JWKS_REFRESH_COOLDOWN_SECONDS)
            ):
                return keys

        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{supabase_url}/auth/v1/.well-known/jwks.json")
                response.raise_for_status()
                payload = response.json()
        except httpx.HTTPError as error:
            raise SupabaseJWKSUnavailable("Could not retrieve Supabase signing keys") from error
        except ValueError as error:
            raise SupabaseJWKSUnavailable("Supabase returned invalid signing keys") from error

        keys = payload.get("keys") if isinstance(payload, dict) else None
        if not isinstance(keys, list) or not keys or not all(isinstance(key, dict) for key in keys):
            raise SupabaseJWKSUnavailable("Supabase returned invalid signing keys")

        fetched_at = time.monotonic()
        _jwks_cache = (
            supabase_url,
            fetched_at,
            fetched_at + _JWKS_CACHE_TTL_SECONDS,
            keys,
        )
        return keys


def _find_es256_key(keys: list[dict[str, Any]], key_id: str) -> dict[str, Any] | None:
    return next(
        (
            key
            for key in keys
            if key.get("kid") == key_id
            and key.get("kty") == "EC"
            and key.get("crv") == "P-256"
            and key.get("alg") == "ES256"
            and key.get("use") == "sig"
        ),
        None,
    )


async def _get_es256_key(key_id: str) -> dict[str, Any]:
    keys = await _load_jwks()
    key = _find_es256_key(keys, key_id)
    if key is None:
        keys = await _load_jwks(force_refresh=True)
        key = _find_es256_key(keys, key_id)
    if key is None:
        raise JWTError("Supabase signing key was not found")
    return key


async def verify_supabase_jwt(token: str) -> UUID:
    header = jwt.get_unverified_header(token)
    algorithm = header.get("alg")

    if algorithm == "HS256":
        if not settings.supabase_jwt_secret:
            raise JWTError("Supabase JWT secret is not configured")
        signing_key: str | dict[str, Any] = settings.supabase_jwt_secret
    elif algorithm == "ES256":
        key_id = header.get("kid")
        if not isinstance(key_id, str) or not key_id:
            raise JWTError("Supabase token has no signing key ID")
        signing_key = await _get_es256_key(key_id)
    else:
        raise JWTError("Unsupported Supabase JWT algorithm")

    issuer = f"{settings.supabase_url.rstrip('/')}/auth/v1"
    payload = jwt.decode(
        token,
        signing_key,
        algorithms=[algorithm],
        audience="authenticated",
        issuer=issuer,
    )
    subject = payload.get("sub")
    if not isinstance(subject, str) or not subject:
        raise JWTError("Token has no subject")
    return UUID(subject)
