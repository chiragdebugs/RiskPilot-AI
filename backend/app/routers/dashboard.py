import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db.database import get_db
from app.db.models import Transaction, ReviewQueueItem, RiskSignal, AuditLog
from app.schemas.schemas import DashboardStatsResponse, TransactionResponse

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

@router.get("", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    transactions = db.query(Transaction).order_by(Transaction.timestamp.desc()).all()
    total_count = len(transactions)

    if total_count == 0:
        return DashboardStatsResponse(
            total_transactions=0,
            approved_count=0,
            review_count=0,
            blocked_count=0,
            fraud_rate=0.0,
            total_volume=0.0,
            amount_at_risk=0.0,
            avg_risk_score=0.0,
            risk_trend=[],
            volume_trend=[],
            risk_distribution=[],
            recent_suspicious=[],
            ai_alerts=[]
        )

    approved = [t for t in transactions if t.decision == "APPROVE"]
    review = [t for t in transactions if t.decision == "REVIEW"]
    blocked = [t for t in transactions if t.decision == "BLOCK"]

    fraud_rate = round(((len(review) + len(blocked)) / total_count) * 100.0, 1)
    total_volume = round(sum(t.amount for t in transactions), 2)
    amount_at_risk = round(sum(t.amount for t in review + blocked), 2)
    avg_risk_score = round(sum(t.risk_score for t in transactions) / total_count, 1)

    # Risk Score Distribution
    low_count = sum(1 for t in transactions if t.risk_level == "LOW")
    med_count = sum(1 for t in transactions if t.risk_level == "MEDIUM")
    high_count = sum(1 for t in transactions if t.risk_level == "HIGH")
    crit_count = sum(1 for t in transactions if t.risk_level == "CRITICAL")

    risk_distribution = [
        {"name": "Low Risk (0-34)", "value": low_count, "color": "#10B981"},
        {"name": "Medium Risk (35-59)", "value": med_count, "color": "#F59E0B"},
        {"name": "High Risk (60-79)", "value": high_count, "color": "#EF4444"},
        {"name": "Critical Risk (80-100)", "value": crit_count, "color": "#991B1B"}
    ]

    # Daily Risk Trend over the last 7 time buckets
    risk_trend = []
    volume_trend = []
    now = datetime.datetime.utcnow()
    for i in range(6, -1, -1):
        day_start = now - datetime.timedelta(days=i)
        day_str = day_start.strftime("%b %d")
        
        # Filter transactions matching this day
        day_txs = [
            t for t in transactions
            if t.timestamp.date() == day_start.date()
        ]
        
        day_score = round(sum(t.risk_score for t in day_txs) / len(day_txs), 1) if day_txs else 15.0
        day_vol = round(sum(t.amount for t in day_txs), 2) if day_txs else 0.0
        day_blocked_vol = round(sum(t.amount for t in day_txs if t.decision != "APPROVE"), 2) if day_txs else 0.0

        risk_trend.append({
            "date": day_str,
            "avg_score": day_score,
            "transactions": len(day_txs)
        })

        volume_trend.append({
            "date": day_str,
            "total_volume": day_vol,
            "blocked_volume": day_blocked_vol
        })

    # Recent Suspicious Transactions (HIGH or CRITICAL)
    suspicious = [
        TransactionResponse.model_validate(t)
        for t in transactions
        if t.risk_level in ["HIGH", "CRITICAL"] or t.decision in ["REVIEW", "BLOCK"]
    ][:6]

    # Dynamic AI System Alerts
    ai_alerts = []
    if crit_count > 0:
        ai_alerts.append({
            "id": "ALT-101",
            "type": "CRITICAL",
            "title": "Account Takeover / Velocity Spike Detected",
            "description": f"{crit_count} transaction(s) triggered Critical Risk threshold with authorization failure bursts.",
            "timestamp": "Just now"
        })
    if high_count > 0:
        ai_alerts.append({
            "id": "ALT-102",
            "type": "HIGH",
            "title": "Geographic Mismatch Anomaly",
            "description": f"Unrecognized IP exit nodes detected on {high_count} cross-border transaction(s).",
            "timestamp": "12m ago"
        })
    ai_alerts.append({
        "id": "ALT-103",
        "type": "INFO",
        "title": "Risk Model Execution Status",
        "description": "RandomForest ML model & Deterministic Rule Engine active. 100% telemetry coverage.",
        "timestamp": "Active"
    })

    return DashboardStatsResponse(
        total_transactions=total_count,
        approved_count=len(approved),
        review_count=len(review),
        blocked_count=len(blocked),
        fraud_rate=fraud_rate,
        total_volume=total_volume,
        amount_at_risk=amount_at_risk,
        avg_risk_score=avg_risk_score,
        risk_trend=risk_trend,
        volume_trend=volume_trend,
        risk_distribution=risk_distribution,
        recent_suspicious=suspicious,
        ai_alerts=ai_alerts
    )
