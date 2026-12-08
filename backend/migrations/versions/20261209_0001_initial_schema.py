"""Create initial FleetFlow schema

Revision ID: 20261209_0001
Revises:
"""

from alembic import op

from app.models.base import Base
import app.models  # noqa: F401


revision = "20261209_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    bind = op.get_bind()
    Base.metadata.create_all(bind=bind)


def downgrade() -> None:
    bind = op.get_bind()
    Base.metadata.drop_all(bind=bind)
