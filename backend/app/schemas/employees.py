from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from app.models.user import AccountStatus, UserRole


class EmployeeCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=200)
    username: str = Field(min_length=3, max_length=100)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=30)


class EmployeePatch(BaseModel):
    full_name: str | None = Field(default=None, max_length=200)
    username: str | None = Field(default=None, max_length=100)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)


class EmployeeStatusPatch(BaseModel):
    account_status: AccountStatus


class EmployeeResponse(BaseModel):
    id: UUID
    company_id: UUID
    auth_user_id: UUID
    full_name: str
    username: str
    email: str | None
    phone: str | None
    role: UserRole
    account_status: AccountStatus
    must_change_password: bool

    model_config = {"from_attributes": True}
