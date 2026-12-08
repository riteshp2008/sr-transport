from datetime import date
from uuid import UUID

from pydantic import BaseModel


class AssignmentCreate(BaseModel):
    truck_id: UUID
    employee_id: UUID
    start_date: date


class AssignmentResponse(BaseModel):
    id: UUID
    company_id: UUID
    truck_id: UUID
    employee_id: UUID
    assigned_by: UUID
    start_date: date
    end_date: date | None
    is_active: bool

    model_config = {"from_attributes": True}
