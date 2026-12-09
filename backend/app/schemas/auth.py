from uuid import UUID

from pydantic import BaseModel, Field

from app.models.user import AccountStatus, UserRole


class AuthMeResponse(BaseModel):
    id: UUID
    company_id: UUID
    auth_user_id: UUID
    full_name: str
    username: str
    role: UserRole
    account_status: AccountStatus
    must_change_password: bool

    model_config = {"from_attributes": True}


class ChangePasswordRequest(BaseModel):
    new_password: str = Field(min_length=12)
