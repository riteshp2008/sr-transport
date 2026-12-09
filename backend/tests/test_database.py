import ssl
from unittest.mock import Mock

import pytest

from app.core import database


def test_build_connect_args_uses_verified_ca_for_pg8000(monkeypatch: pytest.MonkeyPatch) -> None:
    ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    create_default_context = Mock(return_value=ssl_context)
    monkeypatch.setattr(
        database,
        "settings",
        Mock(
            database_url="postgresql+pg8000://user:pass@db.example.test:5432/fleetflow",
            database_sslrootcert="supabase-ca.crt",
        ),
    )
    monkeypatch.setattr(database.ssl, "create_default_context", create_default_context)

    assert database._build_connect_args() == {"ssl_context": ssl_context}
    create_default_context.assert_called_once_with(cafile="supabase-ca.crt")
    assert ssl_context.check_hostname
    assert ssl_context.verify_mode == ssl.CERT_REQUIRED


def test_build_connect_args_uses_system_trust_store_for_pg8000(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    ssl_context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    create_default_context = Mock(return_value=ssl_context)
    monkeypatch.setattr(
        database,
        "settings",
        Mock(
            database_url="postgresql+pg8000://user:pass@db.example.test:5432/fleetflow",
            database_sslrootcert="",
        ),
    )
    monkeypatch.setattr(database.ssl, "create_default_context", create_default_context)

    assert database._build_connect_args() == {"ssl_context": ssl_context}
    create_default_context.assert_called_once_with(cafile=None)


def test_build_connect_args_rejects_ca_with_unsupported_driver(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(
        database,
        "settings",
        Mock(
            database_url="postgresql+psycopg://user:pass@db.example.test:5432/fleetflow",
            database_sslrootcert="supabase-ca.crt",
        ),
    )

    with pytest.raises(ValueError, match="requires the postgresql\\+pg8000 driver"):
        database._build_connect_args()
