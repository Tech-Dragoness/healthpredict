"""
api/routes/admin.py  –  Admin-only endpoints for staff management.
"""
import logging
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.connection import get_db
from app.models.models import User, UserRole
from app.schemas.schemas import StaffCreate, StaffUpdate, StaffResponse
from app.core.security import hash_password
from app.core.dependencies import require_admin

from app.models.models import AuditEventType
from app.services.audit_service import log_event

router = APIRouter(prefix="/admin", tags=["admin"])
logger = logging.getLogger(__name__)


def _make_staff_id(count: int) -> str:
    return f"STF-{count:06d}"


@router.get("/staff", response_model=list[StaffResponse])
async def list_staff(
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.role == UserRole.staff).order_by(User.created_at.desc())
    )
    return result.scalars().all()


@router.post("/staff", response_model=StaffResponse, status_code=status.HTTP_201_CREATED)
async def create_staff(
    payload: StaffCreate,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(User).where(User.email == str(payload.email)))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this email already exists.",
        )

    count_result = await db.execute(
        select(func.count()).where(User.role == UserRole.staff)
    )
    count = count_result.scalar_one()

    staff = User(
        user_id=_make_staff_id(count + 1),
        full_name=payload.full_name,
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        email=str(payload.email),
        hashed_password=hash_password(payload.password),
        role=UserRole.staff,
        must_change_password=True,   # Staff must change on first login
        is_active=True,
    )
    db.add(staff)
    await db.flush()
    await db.refresh(staff)
    await log_event(db, AuditEventType.staff_created,
                    actor_id=current_admin.user_id, target_id=staff.user_id)
    return staff


@router.get("/staff/{staff_id}", response_model=StaffResponse)
async def get_staff(
    staff_id: UUID,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == staff_id, User.role == UserRole.staff)
    )
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found.")
    return staff


@router.put("/staff/{staff_id}", response_model=StaffResponse)
async def update_staff(
    staff_id: UUID,
    payload: StaffUpdate,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == staff_id, User.role == UserRole.staff)
    )
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found.")

    if payload.full_name is not None:
        staff.full_name = payload.full_name
    if payload.email is not None:
        # Check duplicate
        dup = await db.execute(
            select(User).where(User.email == str(payload.email), User.id != staff_id)
        )
        if dup.scalar_one_or_none():
            raise HTTPException(status_code=409, detail="Email already in use.")
        staff.email = str(payload.email)

    await db.flush()
    await db.refresh(staff)
    return staff


@router.delete("/staff/{staff_id}", status_code=status.HTTP_204_NO_CONTENT)
async def deactivate_staff(
    staff_id: UUID,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == staff_id, User.role == UserRole.staff)
    )
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found.")
    staff.is_active = False
    await db.flush()
    await log_event(db, AuditEventType.staff_deactivated,
                    actor_id=current_admin.user_id, target_id=staff.user_id)
    

@router.put("/staff/{staff_id}/activate", response_model=StaffResponse)
async def activate_staff(
    staff_id: UUID,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == staff_id, User.role == UserRole.staff)
    )
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found.")
    staff.is_active = True
    await db.flush()
    await db.refresh(staff)
    await log_event(db, AuditEventType.staff_activated,
                    actor_id=current_admin.user_id, target_id=staff.user_id)
    return staff

@router.delete("/staff/{staff_id}/permanent", status_code=status.HTTP_204_NO_CONTENT)
async def hard_delete_staff(
    staff_id: UUID,
    current_admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == staff_id, User.role == UserRole.staff)
    )
    staff = result.scalar_one_or_none()
    if not staff:
        raise HTTPException(status_code=404, detail="Staff member not found.")
    await log_event(db, AuditEventType.staff_deleted,
                    actor_id=current_admin.user_id,
                    target_id=staff.user_id,
                    extra=staff.email)
    await db.delete(staff)