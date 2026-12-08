from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.export_log import ExportLog, ExportStatus
from app.models.user import User, UserRole
from app.schemas.reports import ExportLogResponse, ReportExportRequest
from app.services.report_service import ReportService


router = APIRouter(prefix="/reports", tags=["reports"])


@router.get("", response_model=list[ExportLogResponse])
async def list_reports(
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
) -> list[ExportLog]:
    return list(
        db.scalars(
            select(ExportLog)
            .where(ExportLog.company_id == user.company_id)
            .order_by(ExportLog.created_at.desc())
        )
    )


@router.post("/export")
async def export_report(
    payload: ReportExportRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_role(UserRole.ADMIN)),
):
    if payload.end_date < payload.start_date:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="End date must be on or after start date",
        )

    workbook = ReportService(db, user.company_id).generate(
        payload.start_date,
        payload.end_date,
    )
    export = ExportLog(
        company_id=user.company_id,
        requested_by=user.id,
        report_type=payload.report_type,
        start_date=payload.start_date,
        end_date=payload.end_date,
        status=ExportStatus.COMPLETED,
    )
    db.add(export)
    db.commit()

    filename = f"fleetflow_{payload.start_date}_to_{payload.end_date}.xlsx"
    return StreamingResponse(
        workbook,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
