from typing import Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.db.database import get_db
from app.db.models import Transaction
from app.schemas.schemas import TransactionResponse

router = APIRouter(prefix="/api/transactions", tags=["Transactions"])

@router.get("")
def get_transactions(
    db: Session = Depends(get_db),
    search: Optional[str] = None,
    decision: Optional[str] = None,
    risk_level: Optional[str] = None,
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
        query = query.filter(Transaction.decision == decision.upper())

    if risk_level and risk_level.upper() != "ALL":
        query = query.filter(Transaction.risk_level == risk_level.upper())

    total = query.count()
    offset = (page - 1) * limit
    transactions = query.order_by(Transaction.timestamp.desc()).offset(offset).limit(limit).all()

    return {
        "total": total,
        "page": page,
        "limit": limit,
        "total_pages": (total + limit - 1) // limit,
        "items": [TransactionResponse.model_validate(t) for t in transactions]
    }


@router.get("/{transaction_id}", response_model=TransactionResponse)
def get_transaction_by_id(transaction_id: str, db: Session = Depends(get_db)):
    tx = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail=f"Transaction '{transaction_id}' not found.")
    return TransactionResponse.model_validate(tx)
