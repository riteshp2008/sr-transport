import re
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.models.user import AccountStatus, UserRole


def _normalize_phone_number(value: str) -> str:
    phone = re.sub(r"\s|[().-]", "", value)
    if re.fullmatch(r"\d{10}", phone):
        phone = f"+91{phone}"
    if not re.fullmatch(r"\+[1-9]\d{7,14}", phone):
        raise ValueError(
            "Enter a 10-digit Indian number or an international number with country code"
        )
    return phone


class EmployeeCreate(BaseModel):
    full_name: str = Field(min_length=1, max_length=200)
    username: str | None = Field(default=None, min_length=3, max_length=100)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    password: str = Field(min_length=12, max_length=128)

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str | None) -> str | None:
        return _normalize_phone_number(value) if value is not None else None

    @model_validator(mode="after")
    def require_one_login_identifier(self) -> "EmployeeCreate":
        if (self.email is None) == (self.phone is None):
            raise ValueError("Provide either an email address or a phone number")
        return self


class EmployeePatch(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=200)
    username: str | None = Field(default=None, min_length=3, max_length=100)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str | None) -> str | None:
        return _normalize_phone_number(value) if value is not None else None


class EmployeePasswordReset(BaseModel):
    new_password: str = Field(min_length=12, max_length=128)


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
