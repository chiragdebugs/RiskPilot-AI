import datetime
from fastapi import APIRouter, Depends
from sqlalchemy import case, func, or_
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.db.models import RuleExecution, Transaction
from app.schemas.schemas import DashboardStatsResponse, TransactionResponse

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("", response_model=DashboardStatsResponse)
def get_dashboard_stats(db: Session = Depends(get_db)):
    agg = db.query(
        func.count(Transaction.id).label("total_count"),
        func.coalesce(func.sum(case((Transaction.decision == "APPROVE", 1), else_=0)), 0).label("approved_count"),
        func.coalesce(func.sum(case((Transaction.decision == "REVIEW", 1), else_=0)), 0).label("review_count"),
        func.coalesce(func.sum(case((Transaction.decision == "BLOCK", 1), else_=0)), 0).label("blocked_count"),
        func.coalesce(func.sum(Transaction.amount), 0.0).label("total_volume"),
        func.coalesce(func.sum(case((Transaction.decision == "APPROVE", Transaction.amount), else_=0.0)), 0.0).label("settled_volume"),
        func.coalesce(func.sum(case((Transaction.decision == "BLOCK", Transaction.amount), else_=0.0)), 0.0).label("blocked_volume"),
        func.coalesce(func.sum(case((Transaction.decision.in_(["REVIEW", "BLOCK"]), Transaction.amount), else_=0.0)), 0.0).label("amount_at_risk"),
        func.coalesce(func.avg(Transaction.risk_score), 0.0).label("avg_risk_score"),
        func.coalesce(func.sum(case((Transaction.risk_level == "LOW", 1), else_=0)), 0).label("low_count"),
        func.coalesce(func.sum(case((Transaction.risk_level == "MEDIUM", 1), else_=0)), 0).label("med_count"),
        func.coalesce(func.sum(case((Transaction.risk_level == "HIGH", 1), else_=0)), 0).label("high_count"),
        func.coalesce(func.sum(case((Transaction.risk_level == "CRITICAL", 1), else_=0)), 0).label("crit_count"),
    ).one()

    total_count = int(agg.total_count or 0)
    if total_count == 0:
        return DashboardStatsResponse(
            total_transactions=0,
            approved_count=0,
            review_count=0,
            blocked_count=0,
            fraud_rate=0.0,
            total_volume=0.0,
            settled_volume=0.0,
            blocked_volume=0.0,
            amount_at_risk=0.0,
            avg_risk_score=0.0,
            risk_trend=[],
            volume_trend=[],
            risk_distribution=[],
            recent_suspicious=[],
            ai_alerts=[]
        )

    approved_count = int(agg.approved_count or 0)
    review_count = int(agg.review_count or 0)
    blocked_count = int(agg.blocked_count or 0)

    fraud_rate = round(((review_count + blocked_count) / total_count) * 100.0, 1)
    total_volume = round(float(agg.total_volume or 0.0), 2)
    settled_volume = round(float(agg.settled_volume or 0.0), 2)
    blocked_volume = round(float(agg.blocked_volume or 0.0), 2)
    amount_at_risk = round(float(agg.amount_at_risk or 0.0), 2)
    avg_risk_score = round(float(agg.avg_risk_score or 0.0), 1)

    low_count = int(agg.low_count or 0)
    med_count = int(agg.med_count or 0)
    high_count = int(agg.high_count or 0)
    crit_count = int(agg.crit_count or 0)

    risk_distribution = [
        {"name": "Low Risk (0-34)", "level": "LOW", "value": low_count, "color": "#4E8752"},
        {"name": "Medium Risk (35-59)", "level": "MEDIUM", "value": med_count, "color": "#C28E38"},
        {"name": "High Risk (60-79)", "level": "HIGH", "value": high_count, "color": "#A84332"},
        {"name": "Critical Risk (80-100)", "level": "CRITICAL", "value": crit_count, "color": "#D94132"},
    ]

    # Query only last 7 days of transactions for daily trend buckets
    now = datetime.datetime.utcnow()
    window_start = (now - datetime.timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)
    recent_window_txs = (
        db.query(Transaction.timestamp, Transaction.risk_score, Transaction.amount, Transaction.decision)
        .filter(Transaction.timestamp >= window_start)
        .all()
    )

    by_date = {}
    for ts, r_score, amt, dec in recent_window_txs:
        d = ts.date()
        by_date.setdefault(d, []).append((float(r_score), float(amt), dec))

    risk_trend = []
    volume_trend = []
    for i in range(6, -1, -1):
        day_dt = now - datetime.timedelta(days=i)
        day_str = day_dt.strftime("%b %d")
        day_items = by_date.get(day_dt.date(), [])

        day_score = round(sum(x[0] for x in day_items) / len(day_items), 1) if day_items else 0.0
        day_vol = round(sum(x[1] for x in day_items), 2)
        day_blocked_vol = round(sum(x[1] for x in day_items if x[2] != "APPROVE"), 2)

        risk_trend.append({
            "date": day_str,
            "avg_score": day_score,
            "transactions": len(day_items),
        })
        volume_trend.append({
            "date": day_str,
            "total_volume": day_vol,
            "blocked_volume": day_blocked_vol,
        })

    # Recent suspicious transactions (limited directly in SQL)
    suspicious_rows = (
        db.query(Transaction)
        .filter(or_(Transaction.risk_level.in_(["HIGH", "CRITICAL"]), Transaction.decision.in_(["REVIEW", "BLOCK"])))
        .order_by(Transaction.timestamp.desc())
        .limit(6)
        .all()
    )
    suspicious = [TransactionResponse.model_validate(t) for t in suspicious_rows]

    # Data-driven System Alerts derived from observed rule executions
    triggered_counts = dict(
        db.query(RuleExecution.rule_code, func.count(RuleExecution.id))
        .filter(RuleExecution.triggered.is_(True))
        .group_by(RuleExecution.rule_code)
        .all()
    )

    ai_alerts = []
    if crit_count > 0:
        auth_bursts = int(triggered_counts.get("RULE_FAILED_ATTEMPTS_BEFORE_SUCCESS", 0))
        vel_bursts = int(triggered_counts.get("RULE_RAPID_VELOCITY", 0))
        ai_alerts.append({
            "id": "ALT-101",
            "type": "CRITICAL",
            "title": "Critical Risk Transactions Detected",
            "description": (
                f"{crit_count} transaction(s) reached CRITICAL severity "
                f"({auth_bursts} auth-failure trigger(s), {vel_bursts} velocity burst trigger(s))."
            ),
            "timestamp": "Current",
        })

    proxy_hits = int(triggered_counts.get("RULE_PROXY_IP_DETECTED", 0))
    geo_hits = int(triggered_counts.get("RULE_NEW_LOCATION_UNUSUAL_AMT", 0))
    if proxy_hits > 0 or geo_hits > 0:
        ai_alerts.append({
            "id": "ALT-102",
            "type": "HIGH",
            "title": "Network & Geographic Rule Triggers",
            "description": (
                f"{proxy_hits} anonymizing proxy IP trigger(s) and "
                f"{geo_hits} unusual-location amount trigger(s) recorded."
            ),
            "timestamp": "Telemetry",
        })

    ai_alerts.append({
        "id": "ALT-103",
        "type": "INFO",
        "title": "Composite Risk Engine Active",
        "description": (
            f"Evaluating {total_count} stored record(s) across 8 risk signals (75%), "
            "synthetic-trained RandomForest ML (25%), and 7 deterministic rules."
        ),
        "timestamp": "Active",
    })

    return DashboardStatsResponse(
        total_transactions=total_count,
        approved_count=approved_count,
        review_count=review_count,
        blocked_count=blocked_count,
        fraud_rate=fraud_rate,
        total_volume=total_volume,
        settled_volume=settled_volume,
        blocked_volume=blocked_volume,
        amount_at_risk=amount_at_risk,
        avg_risk_score=avg_risk_score,
        risk_trend=risk_trend,
        volume_trend=volume_trend,
        risk_distribution=risk_distribution,
        recent_suspicious=suspicious,
        ai_alerts=ai_alerts,
    )
