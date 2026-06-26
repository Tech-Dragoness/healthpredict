"""
models/  –  SQLAlchemy ORM models.
All sensitive fields (passwords) are stored as bcrypt hashes.
"""
import uuid
import enum
from datetime import datetime, date
from sqlalchemy import (
    Column, String, Enum, Boolean, Date, DateTime,
    Numeric, ForeignKey, Text, Integer
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.db.connection import Base


class UserRole(str, enum.Enum):
    user = "user"
    staff = "staff"
    admin = "admin"


class ApplicationStatus(str, enum.Enum):
    sent = "sent"
    viewed = "viewed"
    completed = "completed"


class AIStatus(str, enum.Enum):
    processing = "processing"
    done = "done"
    cancelled = "cancelled"
    

class AuditEventType(str, enum.Enum):
    # Application events
    application_created  = "application_created"
    application_viewed   = "application_viewed"
    application_updated  = "application_updated"
    application_deleted  = "application_deleted"
    report_sent          = "report_sent"
    # User account events
    user_created         = "user_created"
    user_email_changed   = "user_email_changed"
    user_password_changed = "user_password_changed"
    # Auth events
    admin_login          = "admin_login"
    # Staff lifecycle events
    staff_created        = "staff_created"
    staff_deactivated    = "staff_deactivated"
    staff_activated      = "staff_activated"
    staff_deleted        = "staff_deleted"


# ── User ───────────────────────────────────────────────────────────────────────
class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(String(12), unique=True, nullable=False)   # e.g. USR-000001
    full_name = Column(String(120), nullable=False)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(Enum(UserRole, name="user_role", create_type=False), nullable=False, default=UserRole.user)
    must_change_password = Column(Boolean, nullable=False, default=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    applications = relationship("Application", back_populates="user", cascade="all, delete-orphan", foreign_keys="[Application.user_id]")


# ── Application ────────────────────────────────────────────────────────────────
class Application(Base):
    __tablename__ = "applications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_ref = Column(String(20), unique=True, nullable=False)   # e.g. APP-000001
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # Blood test values
    glucose = Column(Numeric(8, 2), nullable=False)
    haemoglobin = Column(Numeric(8, 2), nullable=False)
    cholesterol = Column(Numeric(8, 2), nullable=False)

    # Derived from user at submission time (snapshot)
    age_at_submission = Column(Integer, nullable=False)
    gender_at_submission = Column(String(20), nullable=False)

    # AI Remark
    ai_status = Column(Enum(AIStatus, name="ai_status", create_type=False), nullable=False, default=AIStatus.processing)
    remarks = Column(Text, nullable=True)
    remarks_by_staff = Column(Boolean, nullable=False, default=False)  # true = staff wrote it
    patient_notes = Column(Text, nullable=True)   # additional notes from user post-submission

    # Workflow status
    status = Column(Enum(ApplicationStatus, name="application_status", create_type=False), nullable=False, default=ApplicationStatus.sent)

    # Staff who handled it
    handled_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Timestamps for tracking
    sent_at = Column(DateTime(timezone=True), server_default=func.now())
    viewed_at = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user = relationship("User", back_populates="applications", foreign_keys="[Application.user_id]")
    staff = relationship("User", foreign_keys="[Application.handled_by]")
    

# ── Audit Log ──────────────────────────────────────────────────────────────────
class AuditLog(Base):
    __tablename__ = "audit_logs"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_type   = Column(Enum(AuditEventType, name="audit_event_type", create_type=False), nullable=False)
    actor_id     = Column(String(12), nullable=True)   # user_id string e.g. USR-000001
    target_id    = Column(String(12), nullable=True)   # second party e.g. staff being acted on
    app_ref      = Column(String(20), nullable=True)   # e.g. APP-000001
    extra        = Column(Text,       nullable=True)   # freeform detail (e.g. deleted staff email)
    created_at   = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)