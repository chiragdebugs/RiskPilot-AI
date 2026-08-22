from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.db.database import get_db
from app.db.models import AuditLog
from app.schemas.schemas import AuditLogResponse

router = APIRouter(prefix="/api/audit-logs", tags=["Audit Logs"])

@router.get("", response_model=List[AuditLogResponse])
def get_audit_logs(
    db: Session = Depends(get_db),
    search: Optional[str] = None,
    event_type: Optional[str] = None,
    limit: int = Query(50, ge=1, le=200)
):
    query = db.query(AuditLog)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                AuditLog.transaction_id.ilike(term),
                AuditLog.actor.ilike(term),
                AuditLog.final_decision.ilike(term),
                AuditLog.triggered_rules_summary.ilike(term)
            )
        )

    if event_type and event_type.upper() != "ALL":
        query = query.filter(AuditLog.event_type == event_type.upper())

    logs = query.order_by(AuditLog.timestamp.desc()).limit(limit).all()
    return [AuditLogResponse.model_validate(log) for log in logs]
