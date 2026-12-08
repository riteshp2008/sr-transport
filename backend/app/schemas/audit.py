from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class AuditLogResponse(BaseModel):
    id: UUID
    company_id: UUID
    actor_id: UUID
    entity_type: str
    entity_id: UUID
    action: str
    previous_values: dict | None
    new_values: dict | None
    reason: str | None
    correlation_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
