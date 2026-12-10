from typing import Any
from uuid import UUID, uuid4

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.user import AccountStatus, User, UserRole
from app.schemas.deletion import RecordDeletionResponse
from app.schemas.employees import (
    EmployeeCreate,
    EmployeePasswordReset,
    EmployeePatch,
    EmployeeResponse,
    EmployeeStatusPatch,
)
from app.services.audit_service import AuditService
from app.services.record_deletion_service import RecordDeletionService
from app.services.shared_fleet_service import SharedFleetAssignmentService

router = APIRouter(prefix="/employees", tags=["employees"])


async def _supabase_admin_request(
    method: str,
    user_id: UUID | None,
    payload: dict[str, Any],
) -> dict[str, Any]:
    if not settings.supabase_url or not settings.supabase_service_role_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Employee credential service is not configured",
        )

    endpoint = f"{settings.supabase_url.rstrip('/')}/auth/v1/admin/users"
    if user_id is not None:
        endpoint = f"{endpoint}/{user_id}"
    headers = {
        "apikey": settings.supabase_service_role_key,
        "Authorization": f"Bearer {settings.supabase_service_role_key}",
        "Content-Type": "application/json",
    }
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.request(method, endpoint, headers=headers, json=payload)
    except httpx.HTTPError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Employee credential service is unavailable",
        ) from error

    if response.status_code >= 400:
        raise HTTPException(
            status_code=(
                status.HTTP_409_CONFLICT
                if response.status_code == status.HTTP_409_CONFLICT
                else status.HTTP_400_BAD_REQUEST
            ),
            detail="Employee credentials could not be updated",
        )
    if response.status_code == status.HTTP_204_NO_CONTENT:
        return {}
    try:
        body = response.json()
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Employee credential service returned an invalid response",
        ) from error
    if not isinstance(body, dict):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Employee credential service returned an invalid response",
        )
    return body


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
    username = payload.username or f"employee_{uuid4().hex[:12]}"
    if payload.username is not None:
        existing_username = db.scalar(
            select(User.id).where(
                User.company_id == user.company_id,
                User.username == payload.username,
            )
        )
        if existing_username is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Employee username already exists",
            )

    auth_payload: dict[str, Any] = {
        "password": payload.password,
        "user_metadata": {
            "full_name": payload.full_name,
            "username": username,
        },
    }
    if payload.email is not None:
        auth_payload.update({"email": str(payload.email), "email_confirm": True})
    if payload.phone is not None:
        auth_payload.update({"phone": payload.phone, "phone_confirm": True})

    auth_user = await _supabase_admin_request("POST", None, auth_payload)
    try:
        auth_user_id = UUID(str(auth_user["id"]))
    except (KeyError, ValueError, TypeError) as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Employee credential service returned an invalid user",
        ) from error
    employee = User(
        auth_user_id=auth_user_id,
        company_id=user.company_id,
        full_name=payload.full_name,
        username=username,
        email=str(payload.email) if payload.email is not None else None,
        phone=payload.phone,
        role=UserRole.EMPLOYEE,
        account_status=AccountStatus.ACTIVE,
        must_change_password=True,
        created_by=user.id,
    )
    db.add(employee)
    try:
        db.flush()
        SharedFleetAssignmentService(db).assign_all_trucks_to_employee(
            company_id=user.company_id,
            employee_id=employee.id,
            assigned_by=user.id,
        )
    except IntegrityError:
        db.rollback()
        try:
            await _supabase_admin_request("DELETE", auth_user_id, {})
        except HTTPException as error:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Employee profile could not be saved and the Auth account could not be removed",
            ) from error
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee profile or fleet access conflicts with existing data",
        )
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="employee",
        entity_id=employee.id,
        action="CREATE",
        new_values={
            "full_name": payload.full_name,
            "username": username,
            "email": str(payload.email) if payload.email is not None else None,
            "phone": payload.phone,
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
    if not payload.model_fields_set:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide at least one employee field to update",
        )
    if "full_name" in payload.model_fields_set and payload.full_name is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Employee name cannot be cleared",
        )
    if "username" in payload.model_fields_set and payload.username is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Employee username cannot be cleared",
        )
    if "email" in payload.model_fields_set and payload.email is None and employee.email:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Change the email address instead of clearing it",
        )
    if "phone" in payload.model_fields_set and payload.phone is None and employee.phone:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Change the phone number instead of clearing it",
        )
    next_email = (
        str(payload.email)
        if "email" in payload.model_fields_set and payload.email is not None
        else employee.email
    )
    next_phone = (
        payload.phone
        if "phone" in payload.model_fields_set and payload.phone is not None
        else employee.phone
    )
    if not next_email and not next_phone:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="An employee must have an email address or phone number",
        )

    if "username" in payload.model_fields_set and payload.username is not None:
        existing_username = db.scalar(
            select(User.id).where(
                User.company_id == user.company_id,
                User.username == payload.username,
                User.id != employee.id,
            )
        )
        if existing_username is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Employee username already exists",
            )

    auth_updates: dict[str, Any] = {}
    if "email" in payload.model_fields_set and payload.email is not None:
        auth_updates.update({"email": str(payload.email), "email_confirm": True})
    if "phone" in payload.model_fields_set and payload.phone is not None:
        auth_updates.update({"phone": payload.phone, "phone_confirm": True})
    if auth_updates:
        await _supabase_admin_request("PUT", employee.auth_user_id, auth_updates)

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
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee update conflicts with existing data",
        )
    db.refresh(employee)
    return employee


@router.put("/{employee_id}/password", status_code=status.HTTP_204_NO_CONTENT)
async def reset_employee_password(
    employee_id: UUID,
    payload: EmployeePasswordReset,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> None:
    employee = db.scalar(
        select(User).where(
            User.company_id == user.company_id,
            User.id == employee_id,
            User.role == UserRole.EMPLOYEE,
        )
    )
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    await _supabase_admin_request(
        "PUT",
        employee.auth_user_id,
        {"password": payload.new_password},
    )
    employee.must_change_password = True
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="employee",
        entity_id=employee.id,
        action="PASSWORD_RESET",
        new_values={"must_change_password": True},
    )
    db.commit()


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
    try:
        if payload.account_status == AccountStatus.ACTIVE:
            SharedFleetAssignmentService(db).assign_all_trucks_to_employee(
                company_id=user.company_id,
                employee_id=employee.id,
                assigned_by=user.id,
            )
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
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Employee fleet access could not be updated",
        )
    db.refresh(employee)
    return employee


@router.delete("/{employee_id}", response_model=RecordDeletionResponse)
async def delete_employee(
    employee_id: UUID,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> RecordDeletionResponse:
    employee = db.scalar(
        select(User)
        .where(
            User.company_id == user.company_id,
            User.id == employee_id,
            User.role == UserRole.EMPLOYEE,
        )
        .with_for_update()
    )
    if employee is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    previous_values = {
        "full_name": employee.full_name,
        "username": employee.username,
        "account_status": employee.account_status.value,
    }
    if RecordDeletionService(db).employee_has_history(user.company_id, employee.id):
        was_active = employee.account_status == AccountStatus.ACTIVE
        employee.account_status = AccountStatus.INACTIVE
        AuditService(db).record(
            company_id=user.company_id,
            actor_id=user.id,
            entity_type="employee",
            entity_id=employee.id,
            action="ARCHIVE" if was_active else "DELETE_BLOCKED",
            previous_values=previous_values,
            new_values={"account_status": AccountStatus.INACTIVE.value},
            reason="Linked operational or audit history requires retaining this employee.",
        )
        db.commit()
        return RecordDeletionResponse(
            outcome="archived",
            message="Employee deactivated because they have linked history. Existing records were retained.",
        )

    await _supabase_admin_request("DELETE", employee.auth_user_id, {})
    db.delete(employee)
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="employee",
        entity_id=employee.id,
        action="DELETE",
        previous_values=previous_values,
        new_values={"deleted": True},
        reason="Permanently deleted because no linked history exists.",
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        employee = db.scalar(
            select(User)
            .where(
                User.company_id == user.company_id,
                User.id == employee_id,
                User.role == UserRole.EMPLOYEE,
            )
            .with_for_update()
        )
        if employee is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
        previous_values = {
            "full_name": employee.full_name,
            "username": employee.username,
            "account_status": employee.account_status.value,
        }
        employee.account_status = AccountStatus.INACTIVE
        AuditService(db).record(
            company_id=user.company_id,
            actor_id=user.id,
            entity_type="employee",
            entity_id=employee.id,
            action="ARCHIVE",
            previous_values=previous_values,
            new_values={"account_status": AccountStatus.INACTIVE.value},
            reason="A linked record prevented permanent deletion; the employee was retained.",
        )
        db.commit()
        return RecordDeletionResponse(
            outcome="archived",
            message="Employee deactivated because a linked record requires retaining them.",
        )

    return RecordDeletionResponse(
        outcome="deleted",
        message="Employee and their Auth account were permanently deleted because no linked history exists.",
    )
