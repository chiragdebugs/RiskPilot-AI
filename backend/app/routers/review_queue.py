import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import ReviewQueueItem, Transaction, AuditLog
from app.schemas.schemas import ReviewQueueItemResponse, ReviewDecisionRequest

router = APIRouter(prefix="/api/review-queue", tags=["Review Queue"])

@router.get("", response_model=List[ReviewQueueItemResponse])
def get_review_queue(db: Session = Depends(get_db)):
    items = db.query(ReviewQueueItem).order_by(ReviewQueueItem.created_at.desc()).all()
    return [ReviewQueueItemResponse.model_validate(item) for item in items]


@router.post("/{transaction_id}/decision")
def submit_review_decision(
    transaction_id: str,
    body: ReviewDecisionRequest,
    db: Session = Depends(get_db)
):
    item = db.query(ReviewQueueItem).filter(ReviewQueueItem.transaction_id == transaction_id).first()
    tx = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()

    if not tx:
        raise HTTPException(status_code=404, detail=f"Transaction '{transaction_id}' not found.")

    now = datetime.datetime.utcnow()

    # Map reviewer decision to final system decision
    final_dec = "APPROVE" if body.decision == "APPROVED" else ("BLOCK" if body.decision == "BLOCKED" else "REVIEW")

    tx.decision = final_dec

    if item:
        item.status = body.decision
        item.reviewer_decision = body.decision
        item.reviewer_notes = body.notes
        item.assigned_to = body.reviewer_name
        item.reviewed_at = now
    else:
        # Create item if missing
        item = ReviewQueueItem(
            transaction_id=transaction_id,
            status=body.decision,
            reviewer_decision=body.decision,
            reviewer_notes=body.notes,
            assigned_to=body.reviewer_name,
            reviewed_at=now
        )
        db.add(item)

    # Record Audit Log for manual reviewer decision
    audit_entry = AuditLog(
        transaction_id=transaction_id,
        event_type="MANUAL_REVIEW_DECISION",
        actor=body.reviewer_name,
        risk_score=tx.risk_score,
        triggered_rules_summary=f"Human override: {body.decision}",
        ml_score=tx.assessment.ml_anomaly_score if tx.assessment else tx.risk_score,
        ai_decision=tx.investigation.recommended_action if tx.investigation else tx.decision,
        ai_confidence=tx.confidence,
        final_decision=final_dec,
        notes=body.notes or f"Manual review completed by {body.reviewer_name}.",
        system_version="1.0.0-sandbox"
    )
    db.add(audit_entry)
    db.commit()

    return {
        "status": "success",
        "message": f"Review decision '{body.decision}' recorded for transaction {transaction_id}.",
        "final_decision": final_dec
    }
