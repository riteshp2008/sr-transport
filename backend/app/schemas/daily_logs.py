from datetime import date
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.daily_log import DailyActivityType


class DailyLogCreate(BaseModel):
    truck_id: UUID
    log_date: date
    opening_odometer: Decimal = Field(ge=0)
    closing_odometer: Decimal = Field(ge=0)
    activity_type: DailyActivityType
    remarks: str | None = Field(default=None, max_length=2000)
    breakdown_reason: str | None = Field(default=None, max_length=1000)
    idempotency_key: UUID


class DailyLogResponse(BaseModel):
    id: UUID
    company_id: UUID
    truck_id: UUID
    employee_id: UUID
    log_date: date
    opening_odometer: Decimal
    closing_odometer: Decimal
    total_distance: Decimal
    activity_type: DailyActivityType
    remarks: str | None
    breakdown_reason: str | None

    model_config = {"from_attributes": True}


class DailyLogHistoryResponse(DailyLogResponse):
    truck_registration_number: str
    employee_name: str
