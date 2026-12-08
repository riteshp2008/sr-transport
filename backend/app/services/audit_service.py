from uuid import UUID

from sqlalchemy.orm import Session

from app.models.audit import AuditLog


class AuditService:
    def __init__(self, db: Session) -> None:
        self.db = db

    def record(
        self,
        *,
        company_id: UUID,
        actor_id: UUID,
        entity_type: str,
        entity_id: UUID,
        action: str,
        previous_values: dict | None = None,
        new_values: dict | None = None,
        reason: str | None = None,
        correlation_id: str | None = None,
    ) -> None:
        self.db.add(
            AuditLog(
                company_id=company_id,
                actor_id=actor_id,
                entity_type=entity_type,
                entity_id=entity_id,
                action=action,
                previous_values=previous_values,
                new_values=new_values,
                reason=reason,
                correlation_id=correlation_id,
            )
        )
