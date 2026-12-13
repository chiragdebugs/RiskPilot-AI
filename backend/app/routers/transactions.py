from typing import Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.config import settings
from app.db.database import get_db
from app.db.models import Transaction
from app.schemas.schemas import (
    DetailedInvestigationResponse,
    TransactionCreate,
    TransactionResponse,
)
from app.security import rate_limit
from app.services.transaction_pipeline import analyze_and_persist_transaction

router = APIRouter(prefix="/api/transactions", tags=["Transactions"])

SORT_COLUMNS = {
    "timestamp": Transaction.timestamp,
    "amount": Transaction.amount,
    "risk_score": Transaction.risk_score,
}


@router.get("")
def get_transactions(
    db: Session = Depends(get_db),
    search: Optional[str] = None,
    decision: Optional[str] = None,
    risk_level: Optional[str] = None,
    sort_by: str = Query("timestamp"),
    sort_order: str = Query("desc"),
    page: int = Query(1, ge=1),
    limit: int = Query(15, ge=1, le=100)
):
    query = db.query(Transaction)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Transaction.transaction_id.ilike(term),
                Transaction.customer_id.ilike(term),
                Transaction.merchant_name.ilike(term),
                Transaction.location_city.ilike(term),
                Transaction.location_country.ilike(term),
                Transaction.device_id.ilike(term)
            )
        )

    if decision and decision.upper() != "ALL":
        decisions = [d.strip().upper() for d in decision.split(",") if d.strip() and d.strip().upper() != "ALL"]
        if len(decisions) == 1:
            query = query.filter(Transaction.decision == decisions[0])
        elif len(decisions) > 1:
            query = query.filter(Transaction.decision.in_(decisions))

    if risk_level and risk_level.upper() != "ALL":
        levels = [lvl.strip().upper() for lvl in risk_level.split(",") if lvl.strip() and lvl.strip().upper() != "ALL"]
        if len(levels) == 1:
            query = query.filter(Transaction.risk_level == levels[0])
        elif len(levels) > 1:
            query = query.filter(Transaction.risk_level.in_(levels))

    sort_col = SORT_COLUMNS.get(sort_by, Transaction.timestamp)
    order_clause = sort_col.asc() if sort_order.lower() == "asc" else sort_col.desc()

    total = query.count()
    offset = (page - 1) * limit
    transactions = query.order_by(order_clause).offset(offset).limit(limit).all()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": max(1, (total + limit - 1) // limit) if total > 0 else 1,
        "items": [TransactionResponse.model_validate(t) for t in transactions]
    }


@router.post(
    "",
    response_model=DetailedInvestigationResponse,
    dependencies=[Depends(rate_limit("transactions_ingest", lambda: settings.RATE_LIMIT_SIMULATE_PER_MIN))]
)
async def create_transaction(req: TransactionCreate, db: Session = Depends(get_db)):
    """Ingest and analyze a live payment transaction payload using the unified risk pipeline."""
    return await analyze_and_persist_transaction(
        db,
        amount=req.amount,
        currency=req.currency,
        customer_id=req.customer_id,
        merchant_name=req.merchant_name,
        payment_method=req.payment_method,
        device_id=req.device_id,
        ip_address=req.ip_address,
        location_city=req.location_city,
        location_country=req.location_country,
        velocity_last_24h=req.velocity_last_24h,
        failed_attempts_24h=req.failed_attempts_24h,
        use_submitted_customer_profile=False,
        is_simulated=False,
        actor_name="RiskPilot Transaction API",
    )


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction_by_id(transaction_id: str, db: Session = Depends(get_db)):
    tx = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail=f"Transaction '{transaction_id}' not found.")
    return TransactionResponse.model_validate(tx)
