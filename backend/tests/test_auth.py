import base64
import time
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from jose import JWTError, jwt

from app.core import auth


def _base64url_integer(value: int) -> str:
    encoded = base64.urlsafe_b64encode(value.to_bytes(32, "big"))
    return encoded.rstrip(b"=").decode("ascii")


def _es256_key_pair() -> tuple[bytes, dict[str, str]]:
    private_key = ec.generate_private_key(ec.SECP256R1())
    public_numbers = private_key.public_key().public_numbers()
    private_pem = private_key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    )
    public_jwk = {
        "kty": "EC",
        "crv": "P-256",
        "x": _base64url_integer(public_numbers.x),
        "y": _base64url_integer(public_numbers.y),
        "alg": "ES256",
        "use": "sig",
        "kid": "test-key",
    }
    return private_pem, public_jwk


def _token(private_key: bytes, subject: str, issuer: str, algorithm: str) -> str:
    now = int(time.time())
    return jwt.encode(
        {
            "sub": subject,
            "aud": "authenticated",
            "iss": issuer,
            "iat": now,
            "exp": now + 60,
        },
        private_key,
        algorithm=algorithm,
        headers={"kid": "test-key"} if algorithm == "ES256" else None,
    )


@pytest.mark.asyncio
async def test_verify_supabase_jwt_accepts_es256_jwks(monkeypatch: pytest.MonkeyPatch) -> None:
    supabase_url = "https://fleetflow.supabase.co"
    subject = uuid4()
    issuer = f"{supabase_url}/auth/v1"
    private_key, public_jwk = _es256_key_pair()
    load_jwks = AsyncMock(return_value=[public_jwk])
    monkeypatch.setattr(
        auth,
        "settings",
        SimpleNamespace(supabase_url=supabase_url, supabase_jwt_secret=""),
    )
    monkeypatch.setattr(auth, "_load_jwks", load_jwks)

    assert (
        await auth.verify_supabase_jwt(_token(private_key, str(subject), issuer, "ES256"))
        == subject
    )
    load_jwks.assert_awaited_once_with()


@pytest.mark.asyncio
async def test_verify_supabase_jwt_rejects_es256_without_matching_key(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    supabase_url = "https://fleetflow.supabase.co"
    issuer = f"{supabase_url}/auth/v1"
    private_key, _ = _es256_key_pair()
    load_jwks = AsyncMock(return_value=[])
    monkeypatch.setattr(
        auth,
        "settings",
        SimpleNamespace(supabase_url=supabase_url, supabase_jwt_secret=""),
    )
    monkeypatch.setattr(auth, "_load_jwks", load_jwks)

    with pytest.raises(JWTError, match="signing key was not found"):
        await auth.verify_supabase_jwt(_token(private_key, str(uuid4()), issuer, "ES256"))
    assert load_jwks.await_count == 2


@pytest.mark.asyncio
async def test_verify_supabase_jwt_keeps_legacy_hs256_support(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    supabase_url = "https://fleetflow.supabase.co"
    subject = uuid4()
    issuer = f"{supabase_url}/auth/v1"
    secret = "test-only-signing-secret"
    monkeypatch.setattr(
        auth,
        "settings",
        SimpleNamespace(supabase_url=supabase_url, supabase_jwt_secret=secret),
    )

    assert (
        await auth.verify_supabase_jwt(
            _token(secret.encode("ascii"), str(subject), issuer, "HS256")
        )
        == subject
    )
