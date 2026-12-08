import secrets
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.user import AccountStatus, User, UserRole
from app.schemas.employees import (
    EmployeeCreate,
    EmployeePatch,
    EmployeeResponse,
    EmployeeStatusPatch,
)
from app.services.audit_service import AuditService


router = APIRouter(prefix="/employees", tags=["employees"])


@router.get("", response_model=list[EmployeeResponse])
async def list_employees(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> list[User]:
    return list(
        db.scalars(
            select(User)
            .where(User.company_id == user.company_id, User.role == UserRole.EMPLOYEE)
            .order_by(User.full_name)
        )
    )


@router.post("", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
async def create_employee(
    payload: EmployeeCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> User:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Employee credential service is not configured",
        )

    temporary_password = secrets.token_urlsafe(24)
    headers = {
        "apikey": settings.supabase_service_role_key,
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.post(
            f"{settings.supabase_url}/auth/v1/admin/users",
            headers=headers,
            json={
                "email": str(payload.email),
                "password": temporary_password,
                "email_confirm": True,
                "user_metadata": {
                    "full_name": payload.full_name,
                    "username": payload.username,
                },
            },
        )
    if response.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee credentials could not be created",
        )

    auth_user_id = response.json()["id"]
    employee = User(
        auth_user_id=auth_user_id,
        company_id=user.company_id,
        full_name=payload.full_name,
        username=payload.username,
        email=str(payload.email),
        phone=payload.phone,
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        must_change_password=True,
        created_by=user.id,
    )
    db.add(employee)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Employee already exists")
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="employee",
        entity_id=employee.id,
        action="CREATE",
        new_values={
            "full_name": payload.full_name,
            "username": payload.username,
            "email": str(payload.email),
        },
    )
    db.commit()
    db.refresh(employee)
    return employee


@router.patch("/{employee_id}", response_model=EmployeeResponse)
async def patch_employee(
    employee_id: UUID,
    payload: EmployeePatch,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> User:
    employee = db.scalar(
        select(User).where(
            User.company_id == user.company_id,
            User.id == employee_id,
            User.role == UserRole.EMPLOYEE,
        )
    )
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    previous = {column: getattr(employee, column) for column in payload.model_fields_set}
    for column, value in payload.model_dump(exclude_unset=True).items():
        if column == "email" and value is not None:
            value = str(value)
        setattr(employee, column, value)
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="employee",
        entity_id=employee.id,
        action="UPDATE",
        previous_values={key: str(value) for key, value in previous.items()},
        new_values=payload.model_dump(exclude_unset=True, mode="json"),
    )
    db.commit()
    db.refresh(employee)
    return employee


@router.patch("/{employee_id}/status", response_model=EmployeeResponse)
async def patch_employee_status(
    employee_id: UUID,
    payload: EmployeeStatusPatch,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> User:
    employee = db.scalar(
        select(User).where(
            User.company_id == user.company_id,
            User.id == employee_id,
            User.role == UserRole.EMPLOYEE,
        )
    )
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    previous_status = employee.account_status
    employee.account_status = payload.account_status
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="employee",
        entity_id=employee.id,
        action="STATUS_CHANGE",
        previous_values={"account_status": previous_status.value},
        new_values={"account_status": payload.account_status.value},
    )
    db.commit()
    db.refresh(employee)
    return employee
