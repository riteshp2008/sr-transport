from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.auth import SupabaseJWKSUnavailable, verify_supabase_jwt
from app.core.database import get_db
from app.models.truck_assignment import TruckAssignment
from app.models.user import AccountStatus, User, UserRole

bearer = HTTPBearer(auto_error=True)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    try:
        auth_user_id = await verify_supabase_jwt(credentials.credentials)
    except SupabaseJWKSUnavailable as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication signing keys are unavailable",
        ) from error
    except (JWTError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
        )

    user = db.scalar(select(User).where(User.auth_user_id == auth_user_id))
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="User profile not found"
        )
    if user.account_status != AccountStatus.ACTIVE:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Account is inactive")
    return user


def require_role(*roles: UserRole):
    async def dependency(user: User = Depends(get_current_user)) -> User:
        if user.must_change_password:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Password change required before accessing this resource",
            )
        if user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
            )
        return user

    return dependency


def ensure_truck_assigned_to_employee(
    db: Session,
    user: User,
    truck_id: UUID,
) -> None:
    if user.role != UserRole.EMPLOYEE:
        return

    assignment_id = db.scalar(
        select(TruckAssignment.id).where(
            TruckAssignment.company_id == user.company_id,
            TruckAssignment.truck_id == truck_id,
            TruckAssignment.employee_id == user.id,
            TruckAssignment.is_active,
        )
    )
    if assignment_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Truck is not assigned to this employee",
        )


def require_company_resource(request: Request, user: User) -> None:
    resource_company_id = getattr(request.state, "company_id", None)
    if resource_company_id is not None and resource_company_id != user.company_id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resource not found")
