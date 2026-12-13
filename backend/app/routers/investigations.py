from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.config import settings
from app.db.database import get_db
from app.security import rate_limit
from app.db.models import Transaction, Customer, Investigation, RiskAssessment
from app.schemas.schemas import (
    DetailedInvestigationResponse, TransactionResponse, RiskSignalSchema,
    RuleExecutionSchema, InvestigationSchema, ChatMessageRequest, ChatMessageResponse
)
from app.services.ai_investigator import AIInvestigator
from app.services.chat_service import ChatService
from app.services.transaction_pipeline import compute_score_breakdown_from_stored

router = APIRouter(prefix="/api/investigations", tags=["Investigations"])
ai_investigator = AIInvestigator()
chat_service = ChatService()

@router.get("/{transaction_id}", response_model=DetailedInvestigationResponse)
async def get_investigation(transaction_id: str, db: Session = Depends(get_db)):
    tx = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail=f"Transaction '{transaction_id}' not found.")

    cust = db.query(Customer).filter(Customer.customer_id == tx.customer_id).first()
    
    # Extract related DB signals & rules
    signals = [
        RiskSignalSchema(
            signal_name=s.signal_name,
            category=s.category,
            severity=s.severity,
            contribution_score=s.contribution_score,
            description=s.description
        ) for s in tx.signals
    ]

    rules = [
        RuleExecutionSchema(
            rule_code=r.rule_code,
            rule_name=r.rule_name,
            category=r.category,
            severity=r.severity,
            triggered=r.triggered,
            description=r.description
        ) for r in tx.rules
    ]

    # Get ML & Assessment
    assessment = tx.assessment
    ml_score = assessment.ml_anomaly_score if assessment else tx.risk_score
    ml_features = assessment.ml_feature_importances if assessment and assessment.ml_feature_importances else {
        "Baseline Legitimate Profile (No Elevated Shifts)": 100.0
    }

    # Get or generate Investigation (and persist if generated on the fly)
    inv_model = tx.investigation
    if inv_model:
        investigation_schema = InvestigationSchema(
            summary=inv_model.summary,
            risk_level=inv_model.risk_level,
            recommended_action=inv_model.recommended_action,
            confidence=inv_model.confidence,
            evidence=inv_model.evidence_json or [],
            recommended_next_step=inv_model.recommended_next_step,
            limitations=inv_model.limitations_json or [],
            is_fallback=inv_model.is_fallback
        )
    else:
        tx_dict = {
            "transaction_id": tx.transaction_id,
            "amount": tx.amount,
            "currency": tx.currency,
            "merchant_name": tx.merchant_name,
            "payment_method": tx.payment_method,
            "device_id": tx.device_id,
            "location_city": tx.location_city,
            "location_country": tx.location_country,
            "ip_address": tx.ip_address,
            "velocity_last_24h": tx.velocity_last_24h,
            "failed_attempts_24h": tx.failed_attempts_24h
        }
        cust_dict = {
            "customer_id": cust.customer_id if cust else tx.customer_id,
            "account_age_days": cust.account_age_days if cust else 30,
            "baseline_avg_amount": cust.baseline_avg_amount if cust else 100.0,
            "default_device": cust.default_device if cust else "",
            "default_location": cust.default_location if cust else ""
        }

        investigation_schema = await ai_investigator.investigate_transaction(
            tx_dict, cust_dict, tx.risk_score, tx.risk_level, tx.decision,
            tx.confidence, signals, rules, ml_score, ml_features
        )
        db.add(Investigation(
            transaction_id=tx.transaction_id,
            summary=investigation_schema.summary,
            risk_level=investigation_schema.risk_level,
            recommended_action=investigation_schema.recommended_action,
            confidence=investigation_schema.confidence,
            evidence_json=investigation_schema.evidence,
            recommended_next_step=investigation_schema.recommended_next_step,
            limitations_json=investigation_schema.limitations,
            is_fallback=investigation_schema.is_fallback,
        ))
        db.commit()

    return DetailedInvestigationResponse(
        transaction=TransactionResponse.model_validate(tx),
        risk_score=tx.risk_score,
        risk_level=tx.risk_level,
        decision=tx.decision,
        confidence=tx.confidence,
        ml_anomaly_score=ml_score,
        ml_feature_importances=ml_features,
        score_breakdown=compute_score_breakdown_from_stored(tx, ml_score),
        signals=signals,
        rules=rules,
        investigation=investigation_schema
    )


@router.post(
    "/{transaction_id}/chat",
    response_model=ChatMessageResponse,
    dependencies=[Depends(rate_limit("investigation_chat", lambda: settings.RATE_LIMIT_CHAT_PER_MIN))]
)
async def chat_investigation(
    transaction_id: str,
    body: ChatMessageRequest,
    db: Session = Depends(get_db)
):
    tx = db.query(Transaction).filter(Transaction.transaction_id == transaction_id).first()
    if not tx:
        raise HTTPException(status_code=404, detail=f"Transaction '{transaction_id}' not found.")

    cust = db.query(Customer).filter(Customer.customer_id == tx.customer_id).first()
    
    signals = [{"signal_name": s.signal_name, "severity": s.severity, "description": s.description} for s in tx.signals]
    rules = [{"rule_name": r.rule_name, "triggered": r.triggered} for r in tx.rules]

    ctx = {
        "transaction_id": tx.transaction_id,
        "amount": tx.amount,
        "currency": tx.currency,
        "customer_id": tx.customer_id,
        "merchant_name": tx.merchant_name,
        "device_id": tx.device_id,
        "default_device": cust.default_device if cust else "",
        "location_city": tx.location_city,
        "location_country": tx.location_country,
        "default_location": cust.default_location if cust else "",
        "velocity_last_24h": tx.velocity_last_24h,
        "failed_attempts_24h": tx.failed_attempts_24h,
        "risk_score": tx.risk_score,
        "risk_level": tx.risk_level,
        "decision": tx.decision,
        "baseline_avg_amount": cust.baseline_avg_amount if cust else 100.0,
        "signals": signals,
        "rules": rules
    }

    return await chat_service.answer_investigation_question(body.question, ctx)
