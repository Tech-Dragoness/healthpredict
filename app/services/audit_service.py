"""
services/audit_service.py  –  Centralised audit logging helper.
All writes are fire-and-forget within the current DB session.
"""
import logging
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.models import AuditLog, AuditEventType

logger = logging.getLogger(__name__)


async def log_event(
    db: AsyncSession,
    event_type: AuditEventType,
    actor_id: Optional[str] = None,    # user_id string of whoever triggered the event
    target_id: Optional[str] = None,   # user_id string of the affected party (if different)
    app_ref: Optional[str] = None,     # application ref if relevant
    extra: Optional[str] = None,       # any additional detail (e.g. deleted email)
) -> None:
    """
    Append one row to audit_logs within the caller's existing DB session.
    The caller is responsible for committing (or the session's autocommit handles it).
    Errors are swallowed so a logging failure never breaks the main operation.
    """
    try:
        entry = AuditLog(
            event_type=event_type,
            actor_id=actor_id,
            target_id=target_id,
            app_ref=app_ref,
            extra=extra,
        )
        db.add(entry)
    except Exception as e:
        logger.error(f"Audit log write failed [{event_type}]: {e}")