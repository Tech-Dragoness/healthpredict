"""
schemas/  –  Pydantic v2 request/response models.
"""
import re
from datetime import date, datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, field_validator, model_validator

from app.models.models import AIStatus, ApplicationStatus, UserRole

# ── Helpers ────────────────────────────────────────────────────────────────────
NAME_RE = re.compile(r"^[A-Za-z\s\-]{3,120}$")
PASSWORD_RE = re.compile(
    r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&\-_#^])[A-Za-z\d@$!%*?&\-_#^]{8,}$"
)


def _validate_name(v: str) -> str:
    v = v.strip()
    if not NAME_RE.match(v):
        raise ValueError(
            "Name must be at least 3 letters long and may only contain letters, spaces, or hyphens."
        )
    return v


def _validate_password(v: str) -> str:
    if not PASSWORD_RE.match(v):
        raise ValueError(
            "Password must be at least 8 characters and include an uppercase letter, "
            "a lowercase letter, a number, and a special character (@$!%*?&-_#^)."
        )
    return v


# ── Auth schemas ───────────────────────────────────────────────────────────────
class UserSignup(BaseModel):
    full_name: str
    date_of_birth: date
    gender: str
    email: EmailStr
    password: str

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        return _validate_name(v)

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob(cls, v: date) -> date:
        if v >= date.today():
            raise ValueError("Date of birth cannot be today or a future date.")
        return v

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, v: str) -> str:
        allowed = {"male", "female", "other"}
        if v.lower() not in allowed:
            raise ValueError("Please select a valid gender option.")
        return v.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        return _validate_password(v)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class AdminLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    must_change_password: bool = False
    user_id: str
    full_name: str


class ChangePassword(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        return _validate_password(v)

    @model_validator(mode="after")
    def passwords_match(self) -> "ChangePassword":
        if self.new_password != self.confirm_password:
            raise ValueError("New passwords do not match.")
        return self


class UpdateEmail(BaseModel):
    current_password: str
    new_email: EmailStr


# ── User profile ───────────────────────────────────────────────────────────────
class UserProfileResponse(BaseModel):
    id: UUID
    user_id: str
    full_name: str
    date_of_birth: date
    gender: str
    email: str
    role: UserRole
    created_at: Optional[datetime]

    class Config:
        from_attributes = True


# ── Application schemas ────────────────────────────────────────────────────────
class ApplicationCreate(BaseModel):
    glucose: float
    haemoglobin: float
    cholesterol: float

    @field_validator("glucose")
    @classmethod
    def validate_glucose(cls, v: float) -> float:
        if v <= 0 or v > 1000:
            raise ValueError("Glucose must be a positive number (mg/dL), typically between 50 and 500.")
        return round(v, 2)

    @field_validator("haemoglobin")
    @classmethod
    def validate_haemoglobin(cls, v: float) -> float:
        if v <= 0 or v > 30:
            raise ValueError("Haemoglobin must be a positive number (g/dL), typically between 5 and 20.")
        return round(v, 2)

    @field_validator("cholesterol")
    @classmethod
    def validate_cholesterol(cls, v: float) -> float:
        if v <= 0 or v > 1000:
            raise ValueError("Cholesterol must be a positive number (mg/dL), typically between 100 and 500.")
        return round(v, 2)

class ApplicationUpdate(BaseModel):
    glucose: float
    haemoglobin: float
    cholesterol: float

    @field_validator("glucose")
    @classmethod
    def validate_glucose(cls, v: float) -> float:
        if v <= 0 or v > 1000:
            raise ValueError("Glucose must be a positive number (mg/dL), typically between 50 and 500.")
        return round(v, 2)

    @field_validator("haemoglobin")
    @classmethod
    def validate_haemoglobin(cls, v: float) -> float:
        if v <= 0 or v > 30:
            raise ValueError("Haemoglobin must be a positive number (g/dL), typically between 5 and 20.")
        return round(v, 2)

    @field_validator("cholesterol")
    @classmethod
    def validate_cholesterol(cls, v: float) -> float:
        if v <= 0 or v > 1000:
            raise ValueError("Cholesterol must be a positive number (mg/dL), typically between 100 and 500.")
        return round(v, 2)


class PatientNotesUpdate(BaseModel):
    notes: str

    @field_validator("notes")
    @classmethod
    def validate_notes(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Notes cannot be empty.")
        if len(v) > 1000:
            raise ValueError("Notes cannot exceed 1000 characters.")
        return v

class ApplicationResponse(BaseModel):
    id: UUID
    app_ref: str
    glucose: float
    haemoglobin: float
    cholesterol: float
    age_at_submission: int
    gender_at_submission: str
    ai_status: AIStatus
    remarks: Optional[str]
    remarks_by_staff: bool
    status: ApplicationStatus
    sent_at: Optional[datetime]
    viewed_at: Optional[datetime]
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class ApplicationUserView(BaseModel):
    """What the user sees. No ai_status (the user must not know how the AI
    is progressing), and remarks are only ever populated once staff has
    reviewed and finalised the report (status == completed)."""
    id: UUID
    app_ref: str
    glucose: float
    haemoglobin: float
    cholesterol: float
    age_at_submission: int
    gender_at_submission: str
    remarks: Optional[str]
    patient_notes: Optional[str]
    status: ApplicationStatus
    sent_at: Optional[datetime]
    viewed_at: Optional[datetime]
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class ApplicationStaffView(BaseModel):
    """What staff sees — NO full_name, DOB, email. User ID visible."""
    id: UUID
    app_ref: str
    user_display_id: str       # user.user_id  e.g. USR-000001
    glucose: float
    haemoglobin: float
    cholesterol: float
    age_at_submission: int
    gender_at_submission: str
    ai_status: AIStatus
    remarks: Optional[str]
    remarks_by_staff: bool
    patient_notes: Optional[str]
    status: ApplicationStatus
    sent_at: Optional[datetime]
    viewed_at: Optional[datetime]
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True


class StaffRemarkUpdate(BaseModel):
    remarks: str
    cancel_ai: bool = False   # only relevant if ai_status == processing


# ── Admin / Staff management ───────────────────────────────────────────────────
class StaffCreate(BaseModel):
    full_name: str
    date_of_birth: date
    gender: str
    email: EmailStr
    password: str

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        return _validate_name(v)

    @field_validator("date_of_birth")
    @classmethod
    def validate_dob(cls, v: date) -> date:
        if v >= date.today():
            raise ValueError("Date of birth cannot be today or a future date.")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        return _validate_password(v)


class StaffUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            return _validate_name(v)
        return v


class StaffResponse(BaseModel):
    id: UUID
    user_id: str
    full_name: str
    email: str
    date_of_birth: date
    gender: str
    is_active: bool
    must_change_password: bool
    created_at: Optional[datetime]

    class Config:
        from_attributes = True