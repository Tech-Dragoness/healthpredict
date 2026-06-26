"""
api/routes/auth.py  –  Authentication endpoints.
"""
import logging
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.db.connection import get_db
from app.models.models import User, UserRole
from app.schemas.schemas import (
    UserSignup, UserLogin, AdminLogin, TokenResponse,
    ChangePassword, UpdateEmail, UserProfileResponse,
)
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user

from app.models.models import AuditEventType
from app.services.audit_service import log_event

router = APIRouter(prefix="/auth", tags=["auth"])
logger = logging.getLogger(__name__)


def _make_user_id(role: UserRole, count: int) -> str:
    prefix = {"user": "USR", "staff": "STF", "admin": "ADM"}[role.value]
    return f"{prefix}-{count:06d}"


async def _count_users_by_role(db: AsyncSession, role: UserRole) -> int:
    result = await db.execute(
        select(func.count()).where(User.role == role)
    )
    return result.scalar_one()


# ── Sign up ────────────────────────────────────────────────────────────────────
@router.post("/signup", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def signup(payload: UserSignup, db: AsyncSession = Depends(get_db)):
    # Duplicate email check
    existing = await db.execute(select(User).where(User.email == payload.email))
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists. Please log in or use a different email.",
        )

    count = await _count_users_by_role(db, UserRole.user)
    user = User(
        user_id=_make_user_id(UserRole.user, count + 1),
        full_name=payload.full_name,
        date_of_birth=payload.date_of_birth,
        gender=payload.gender,
        email=str(payload.email),
        hashed_password=hash_password(payload.password),
        role=UserRole.user,
        must_change_password=False,
    )
    db.add(user)
    await db.flush()
    await db.refresh(user)
    
    await log_event(db, AuditEventType.user_created, actor_id=user.user_id)

    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token,
        role=user.role,
        must_change_password=False,
        user_id=user.user_id,
        full_name=user.full_name,
    )


# ── User / Staff login ─────────────────────────────────────────────────────────
@router.post("/login", response_model=TokenResponse)
async def login(payload: UserLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == str(payload.email)))
    user: User | None = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Please try again.",
        )
    if user.role == UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin accounts must log in through the admin portal.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account has been deactivated. Please contact an administrator.",
        )

    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    return TokenResponse(
        access_token=token,
        role=user.role,
        must_change_password=user.must_change_password,
        user_id=user.user_id,
        full_name=user.full_name,
    )


# ── Admin login  (separate endpoint: /api/auth/admin/login) ───────────────────
@router.post("/admin/login", response_model=TokenResponse)
async def admin_login(payload: AdminLogin, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == str(payload.email)))
    user: User | None = result.scalar_one_or_none()

    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid admin credentials.",
        )
    if user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This portal is for administrators only.",
        )

    token = create_access_token({"sub": str(user.id), "role": user.role.value})
    
    await log_event(db, AuditEventType.admin_login, actor_id=user.user_id)
    
    return TokenResponse(
        access_token=token,
        role=user.role,
        must_change_password=False,
        user_id=user.user_id,
        full_name=user.full_name,
    )


# ── Get current user profile ───────────────────────────────────────────────────
@router.get("/me", response_model=UserProfileResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# ── Change password ────────────────────────────────────────────────────────────
@router.put("/change-password")
async def change_password(
    payload: ChangePassword,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your current password is incorrect.",
        )
    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one()
    user.hashed_password = hash_password(payload.new_password)
    user.must_change_password = False
    await log_event(db, AuditEventType.user_password_changed, actor_id=current_user.user_id)
    return {"message": "Password updated successfully."}


# ── Update email ───────────────────────────────────────────────────────────────
@router.put("/update-email")
async def update_email(
    payload: UpdateEmail,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your current password is incorrect.",
        )
    if str(payload.new_email).lower() == current_user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New email address must be different from your current email.",
        )
    # Duplicate email check
    existing = await db.execute(
        select(User).where(User.email == str(payload.new_email), User.id != current_user.id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email address is already in use by another account.",
        )
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one()
    user.email = str(payload.new_email)
    await log_event(db, AuditEventType.user_email_changed, actor_id=current_user.user_id)
    return {"message": "Email updated successfully."}

@router.put("/set-password")
async def set_password_forced(
    payload: ChangePassword,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """For staff forced password change — skips current password verification."""
    if not current_user.must_change_password:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This endpoint is only for forced password resets.",
        )
    result = await db.execute(select(User).where(User.id == current_user.id))
    user = result.scalar_one()
    if verify_password(payload.new_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )
    user.hashed_password = hash_password(payload.new_password)
    user.must_change_password = False
    await log_event(db, AuditEventType.user_password_changed, actor_id=current_user.user_id)
    return {"message": "Password set successfully."}