import ssl
from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

engine = None
SessionLocal = None


def _build_connect_args() -> dict[str, ssl.SSLContext]:
    database_url = make_url(settings.database_url)
    if database_url.drivername != "postgresql+pg8000":
        if settings.database_sslrootcert:
            raise ValueError("DATABASE_SSLROOTCERT requires the postgresql+pg8000 driver")
        return {}

    ssl_context = ssl.create_default_context(cafile=settings.database_sslrootcert or None)
    if not ssl_context.check_hostname or ssl_context.verify_mode != ssl.CERT_REQUIRED:
        raise RuntimeError("Database TLS must verify the server certificate and hostname")
    return {"ssl_context": ssl_context}


def get_engine():
    global engine
    if engine is None:
        engine = create_engine(
            settings.database_url,
            connect_args=_build_connect_args(),
            pool_pre_ping=True,
        )
    return engine


def get_session_factory():
    global SessionLocal
    if SessionLocal is None:
        SessionLocal = sessionmaker(
            bind=get_engine(),
            autoflush=False,
            autocommit=False,
        )
    return SessionLocal


def get_db() -> Generator[Session, None, None]:
    session_factory = get_session_factory()
    with session_factory() as session:
        yield session
