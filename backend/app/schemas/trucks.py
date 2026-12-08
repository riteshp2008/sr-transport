from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.truck import TruckStatus


class TruckCreate(BaseModel):
    registration_number: str = Field(min_length=1, max_length=50)
    truck_name: str = Field(min_length=1, max_length=200)
    truck_type: str = Field(min_length=1, max_length=100)
    capacity: str | None = Field(default=None, max_length=100)
    model: str | None = Field(default=None, max_length=100)
    current_odometer: Decimal = Field(default=Decimal("0"), ge=0)
    status: TruckStatus = TruckStatus.AVAILABLE
    notes: str | None = Field(default=None, max_length=2000)


class TruckPatch(BaseModel):
    registration_number: str | None = Field(default=None, max_length=50)
    truck_name: str | None = Field(default=None, max_length=200)
    truck_type: str | None = Field(default=None, max_length=100)
    capacity: str | None = Field(default=None, max_length=100)
    model: str | None = Field(default=None, max_length=100)
    current_odometer: Decimal | None = Field(default=None, ge=0)
    status: TruckStatus | None = None
    notes: str | None = Field(default=None, max_length=2000)
    is_active: bool | None = None


class TruckResponse(BaseModel):
    id: UUID
    company_id: UUID
    registration_number: str
    truck_name: str
    truck_type: str
    capacity: str | None
    model: str | None
    current_odometer: Decimal
    status: TruckStatus
    notes: str | None
    is_active: bool

    model_config = {"from_attributes": True}
