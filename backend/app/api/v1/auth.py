import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.dependencies.auth import bearer, get_current_user
from app.models.user import User
from app.schemas.auth import AuthMeResponse, ChangePasswordRequest
from app.services.audit_service import AuditService

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.get("/me", response_model=AuthMeResponse)
async def get_me(user: User = Depends(get_current_user)) -> AuthMeResponse:
    return AuthMeResponse.model_validate(user)


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    payload: ChangePasswordRequest,
    credentials: HTTPAuthorizationCredentials = Depends(bearer),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    if not settings.supabase_url or not settings.supabase_anon_key:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password service is not configured",
        )

    # Supabase validates the authenticated session and applies password policy.
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {credentials.credentials}",
        "Content-Type": "application/json",
    }
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.put(
            f"{settings.supabase_url}/auth/v1/user",
            headers=headers,
            json={"password": payload.new_password},
        )
    if response.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password could not be changed",
        )
    user.must_change_password = False
    AuditService(db).record(
        company_id=user.company_id,
        actor_id=user.id,
        entity_type="user",
        entity_id=user.id,
        action="PASSWORD_CHANGE",
        new_values={"must_change_password": False},
    )
    db.commit()
