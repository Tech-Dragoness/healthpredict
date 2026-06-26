"""
api/routes/applications.py  –  Application CRUD + staff review endpoints.
"""
import logging
from datetime import date, datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.connection import get_db
from app.models.models import Application, ApplicationStatus, AIStatus, User, UserRole
from app.schemas.schemas import (
    ApplicationCreate, ApplicationUserView, ApplicationStaffView, StaffRemarkUpdate,
    ApplicationUpdate, PatientNotesUpdate,
)
from app.core.dependencies import get_current_user, require_user, require_staff
from app.tasks.ai_tasks import enqueue_ai_job

from app.models.models import AuditEventType
from app.services.audit_service import log_event

router = APIRouter(prefix="/applications", tags=["applications"])
logger = logging.getLogger(__name__)


def _calc_age(dob: date) -> int:
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def _make_app_ref(count: int) -> str:
    return f"APP-{count:06d}"


def _to_user_view(app: Application) -> dict:
    """What the user sees. Remarks are withheld until staff has finalised
    the report (status == completed) — the user must never see the AI's
    in-progress or unreviewed output, only the staff's final response."""
    return {
        "id": app.id,
        "app_ref": app.app_ref,
        "glucose": float(app.glucose),
        "haemoglobin": float(app.haemoglobin),
        "cholesterol": float(app.cholesterol),
        "age_at_submission": app.age_at_submission,
        "gender_at_submission": app.gender_at_submission,
        "remarks": app.remarks if app.status == ApplicationStatus.completed else None,
        "patient_notes": app.patient_notes,
        "status": app.status,
        "sent_at": app.sent_at,
        "viewed_at": app.viewed_at,
        "completed_at": app.completed_at,
    }


# ══════════════════════════════════════════════════════════════════════
#  USER endpoints
# ══════════════════════════════════════════════════════════════════════

@router.post("/", response_model=ApplicationUserView, status_code=status.HTTP_201_CREATED)
async def create_application(
    payload: ApplicationCreate,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    count_result = await db.execute(select(func.count()).select_from(Application))
    count = count_result.scalar_one()

    age = _calc_age(current_user.date_of_birth)

    app = Application(
        app_ref=_make_app_ref(count + 1),
        user_id=current_user.id,
        glucose=payload.glucose,
        haemoglobin=payload.haemoglobin,
        cholesterol=payload.cholesterol,
        age_at_submission=age,
        gender_at_submission=current_user.gender,
        ai_status=AIStatus.processing,
        status=ApplicationStatus.sent,
    )
    db.add(app)
    await db.flush()
    await db.refresh(app)

    # Enqueue AI job (non-blocking)
    await enqueue_ai_job(app.id)
    
    await log_event(db, AuditEventType.application_created,
                    actor_id=current_user.user_id, app_ref=app.app_ref)

    return _to_user_view(app)


@router.get("/my", response_model=list[ApplicationUserView])
async def get_my_applications(
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application)
        .where(Application.user_id == current_user.id)
        .order_by(Application.sent_at.desc())
    )
    apps = result.scalars().all()
    return [_to_user_view(a) for a in apps]


@router.get("/my/{app_id}", response_model=ApplicationUserView)
async def get_my_application(
    app_id: UUID,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id,
            Application.user_id == current_user.id,
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")
    return _to_user_view(app)

@router.put("/my/{app_id}", response_model=ApplicationUserView)
async def update_my_application(
    app_id: UUID,
    payload: ApplicationUpdate,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id,
            Application.user_id == current_user.id,
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")
    if app.status != ApplicationStatus.sent:
        raise HTTPException(
            status_code=400,
            detail="This application can no longer be edited — it has already been viewed by staff.",
        )

    # Mark cancelled so any in-flight worker discards its result
    app.ai_status = AIStatus.cancelled
    app.remarks = None
    app.glucose = payload.glucose
    app.haemoglobin = payload.haemoglobin
    app.cholesterol = payload.cholesterol
    app.age_at_submission = _calc_age(current_user.date_of_birth)
    await db.flush()
    await db.commit()   # Ensure worker sees cancelled BEFORE we re-enqueue

    app.ai_status = AIStatus.processing
    await db.flush()
    await enqueue_ai_job(app.id)
    
    await log_event(db, AuditEventType.application_updated,
                    actor_id=current_user.user_id, app_ref=app.app_ref)

    return _to_user_view(app)

@router.patch("/my/{app_id}/notes", response_model=ApplicationUserView)
async def add_patient_notes(
    app_id: UUID,
    payload: PatientNotesUpdate,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id,
            Application.user_id == current_user.id,
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")
    if app.status == ApplicationStatus.completed:
        raise HTTPException(
            status_code=400,
            detail="Cannot add notes to a completed application.",
        )
    if app.status == ApplicationStatus.sent:
        raise HTTPException(
            status_code=400,
            detail="Application can still be edited — use edit instead of notes.",
        )

    app.patient_notes = payload.notes
    return _to_user_view(app)

@router.delete("/my/{app_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_my_application(
    app_id: UUID,
    current_user: User = Depends(require_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application).where(
            Application.id == app_id,
            Application.user_id == current_user.id,
        )
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")
    if app.status == ApplicationStatus.completed:
        raise HTTPException(
            status_code=400,
            detail="Completed applications cannot be deleted.",
        )

    # Signal any in-flight AI worker to discard its result
    app.ai_status = AIStatus.cancelled
    await db.flush()

    await db.delete(app)
    
    await log_event(db, AuditEventType.application_deleted,
                    actor_id=current_user.user_id, app_ref=app.app_ref)


# ══════════════════════════════════════════════════════════════════════
#  STAFF endpoints
# ══════════════════════════════════════════════════════════════════════

def _to_staff_view(app: Application) -> dict:
    return {
        "id": app.id,
        "app_ref": app.app_ref,
        "user_display_id": app.user.user_id if app.user else "Unknown",
        "glucose": float(app.glucose),
        "haemoglobin": float(app.haemoglobin),
        "cholesterol": float(app.cholesterol),
        "age_at_submission": app.age_at_submission,
        "gender_at_submission": app.gender_at_submission,
        "ai_status": app.ai_status,
        "remarks": app.remarks,
        "remarks_by_staff": app.remarks_by_staff,
        "patient_notes": app.patient_notes,
        "status": app.status,
        "sent_at": app.sent_at,
        "viewed_at": app.viewed_at,
        "completed_at": app.completed_at,
    }


@router.get("/staff/pending", response_model=list[ApplicationStaffView])
async def get_pending_applications(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application)
        .options(selectinload(Application.user))
        .where(Application.status != ApplicationStatus.completed)
        .order_by(Application.sent_at.asc())
    )
    apps = result.scalars().all()
    return [_to_staff_view(a) for a in apps]


@router.get("/staff/completed", response_model=list[ApplicationStaffView])
async def get_completed_applications(
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application)
        .options(selectinload(Application.user))
        .where(Application.status == ApplicationStatus.completed)
        .order_by(Application.completed_at.desc())
    )
    apps = result.scalars().all()
    return [_to_staff_view(a) for a in apps]


@router.get("/staff/{app_id}", response_model=ApplicationStaffView)
async def get_application_staff(
    app_id: UUID,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application)
        .options(selectinload(Application.user))
        .where(Application.id == app_id)
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    # Mark as viewed on first staff open
    if app.status == ApplicationStatus.sent:
        app.status = ApplicationStatus.viewed
        app.viewed_at = datetime.now(timezone.utc)
        await log_event(db, AuditEventType.application_viewed,
                        actor_id=current_user.user_id,
                        target_id=app.user.user_id,
                        app_ref=app.app_ref)
        app.handled_by = current_user.id

    return _to_staff_view(app)


@router.put("/staff/{app_id}/remark")
async def update_remark(
    app_id: UUID,
    payload: StaffRemarkUpdate,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Application)
        .options(selectinload(Application.user))
        .where(Application.id == app_id)
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")
    if app.status == ApplicationStatus.completed:
        raise HTTPException(status_code=400, detail="This application has already been completed.")

    # If AI is still processing and staff wants to cancel it
    if payload.cancel_ai and app.ai_status == AIStatus.processing:
        app.ai_status = AIStatus.cancelled

    original_ai_remarks = app.remarks or ""
    app.remarks = payload.remarks
    app.remarks_by_staff = (
        payload.cancel_ai                                      # staff cancelled AI and wrote their own
        or app.ai_status != AIStatus.done                     # AI never finished
        or payload.remarks.strip() != original_ai_remarks.strip()  # staff edited the AI output
    )
    app.status = ApplicationStatus.completed
    app.completed_at = datetime.now(timezone.utc)
    app.handled_by = current_user.id
    
    await log_event(db, AuditEventType.report_sent,
                    actor_id=current_user.user_id,
                    target_id=app.user.user_id if app.user else None,
                    app_ref=app.app_ref)

    return {"message": "Report submitted successfully. The user has been notified."}


@router.get("/staff/{app_id}/full-report")
async def get_full_report_staff(
    app_id: UUID,
    current_user: User = Depends(require_staff),
    db: AsyncSession = Depends(get_db),
):
    """Returns the full report data for staff to review (user PII included for report generation only — NOT stored in staff view)."""
    result = await db.execute(
        select(Application)
        .options(selectinload(Application.user))
        .where(Application.id == app_id)
    )
    app = result.scalar_one_or_none()
    if not app:
        raise HTTPException(status_code=404, detail="Application not found.")

    # Staff can see full report details for submission only
    return {
        "app_ref": app.app_ref,
        "user_display_id": app.user.user_id,
        "full_name": app.user.full_name,
        "date_of_birth": str(app.user.date_of_birth),
        "email": app.user.email,
        "glucose": float(app.glucose),
        "haemoglobin": float(app.haemoglobin),
        "cholesterol": float(app.cholesterol),
        "age_at_submission": app.age_at_submission,
        "gender_at_submission": app.gender_at_submission,
        "remarks": app.remarks,
        "ai_status": app.ai_status,
        "status": app.status,
        "sent_at": app.sent_at,
        "completed_at": app.completed_at,
    }