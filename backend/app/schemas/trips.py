from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.trip import TripStatus


class TripCreate(BaseModel):
    truck_id: UUID
    starting_location: str = Field(min_length=1, max_length=300)
    destination: str = Field(min_length=1, max_length=300)
    expected_arrival: datetime | None = None
    starting_odometer: Decimal = Field(ge=0)
    remarks: str | None = Field(default=None, max_length=2000)


class TripUpdateRequest(BaseModel):
    new_status: TripStatus
    current_odometer: Decimal = Field(ge=0)
    remarks: str | None = Field(default=None, max_length=2000)
    reason: str | None = Field(default=None, max_length=1000)
    idempotency_key: UUID


class TripCompleteRequest(BaseModel):
    ending_odometer: Decimal = Field(ge=0)
    remarks: str | None = Field(default=None, max_length=2000)
    idempotency_key: UUID


class TripResponse(BaseModel):
    id: UUID
    company_id: UUID
    truck_id: UUID
    created_by: UUID
    starting_location: str
    destination: str
    start_datetime: datetime
    expected_arrival: datetime | None
    actual_arrival: datetime | None
    starting_odometer: Decimal
    current_odometer: Decimal
    ending_odometer: Decimal | None
    calculated_distance: Decimal
    status: TripStatus
    delay_reason: str | None
    cancellation_reason: str | None
    remarks: str | None
    completed_at: datetime | None

    model_config = {"from_attributes": True}
