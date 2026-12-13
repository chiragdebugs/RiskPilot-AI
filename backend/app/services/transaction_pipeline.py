import uuid
from typing import Optional
from sqlalchemy.orm import Session

from app.config import settings
from app.db.models import (
    AuditLog,
    Customer,
    Investigation,
    ReviewQueueItem,
    RiskAssessment,
    RiskSignal,
    RuleExecution,
    Transaction,
)
from app.schemas.schemas import DetailedInvestigationResponse, RuleExecutionSchema, TransactionResponse
from app.services.ai_investigator import AIInvestigator
from app.services.ml_engine import MLEngine
from app.services.risk_engine import RiskEngine, get_risk_level_and_decision
from app.services.rule_engine import RuleEngine

SUSPICIOUS_IP_PREFIXES = ("185.220.", "193.218.", "45.154.", "194.26.")

risk_engine = RiskEngine()
rule_engine = RuleEngine()
ml_engine = MLEngine()
ai_investigator = AIInvestigator()


def compute_score_breakdown_from_stored(
    tx: Transaction,
    ml_score: float,
) -> dict:
    """
    Reconstruct explainable score breakdown for stored transactions on read using
    explicit persisted audit provenance rather than fuzzy score-matching.
    - Composite v2 records (audit log notes contain 'RuleBoost=') compute/read exact
      75/25 weights, rule boost, and policy floor while preserving persisted risk_score.
    - Legacy or unprovenanced records never recalculate scores and never invent
      historical policy-floor metadata.
    """
    persisted_score = round(float(tx.risk_score), 1)
    signal_score = round(sum(s.contribution_score for s in tx.signals), 1)
    stored_rules = [
        RuleExecutionSchema(
            rule_code=r.rule_code,
            rule_name=r.rule_name,
            category=r.category,
            severity=r.severity,
            triggered=r.triggered,
            description=r.description,
        )
        for r in tx.rules
    ]
    core_triggered = [
        r for r in stored_rules
        if r.triggered and r.rule_code != "RULE_MULTI_SIGNAL_ESCALATION"
    ]

    v2_audit_note = next(
        (
            log.notes for log in (tx.audit_logs or [])
            if log.event_type == "TRANSACTION_ANALYZED" and "RuleBoost=" in (log.notes or "")
        ),
        None,
    )

    if v2_audit_note is not None:
        _, composite_breakdown = risk_engine.calculate_composite_score(
            signal_score=signal_score,
            ml_score=float(ml_score),
            rules=stored_rules,
        )
        # Prefer explicitly stored PolicyFloor marker if present in audit note
        if "PolicyFloor=" in v2_audit_note:
            floor_segment = v2_audit_note.split("PolicyFloor=", 1)[1].split(").", 1)[0].strip()
            composite_breakdown["policy_floor_applied"] = None if floor_segment == "None" else floor_segment
        composite_breakdown["final_score"] = persisted_score
        composite_breakdown["is_legacy_scoring"] = False
        composite_breakdown["scoring_note"] = None
        return composite_breakdown

    return {
        "signal_score": persisted_score if (tx.signals and abs(persisted_score - signal_score) <= 0.4) else signal_score,
        "signal_weight": 1.0,
        "weighted_signal_contribution": persisted_score,
        "ml_score": round(float(ml_score), 1),
        "ml_weight": 0.0,
        "weighted_ml_contribution": 0.0,
        "triggered_rule_count": len(core_triggered),
        "rule_boost": 0.0,
        "policy_floor_applied": None,
        "final_score": persisted_score,
        "is_legacy_scoring": True,
        "scoring_note": "Legacy or unprovenanced persisted score (pre-composite engine). Displayed as recorded without recalculation.",
    }


async def analyze_and_persist_transaction(
    db: Session,
    *,
    amount: float,
    currency: str,
    customer_id: str,
    merchant_name: str,
    payment_method: str,
    device_id: str,
    ip_address: str,
    location_city: str,
    location_country: str,
    velocity_last_24h: int,
    failed_attempts_24h: int,
    customer_account_age_days: int = 30,
    customer_baseline_avg_amount: float = 100.0,
    use_submitted_customer_profile: bool = False,
    is_simulated: bool = False,
    scenario_id: Optional[str] = None,
    actor_name: str = "RiskPilot System Engine",
) -> DetailedInvestigationResponse:
    """
    Shared risk evaluation pipeline for both simulated transactions and API ingestion:
    1. Resolve or initialize Customer baseline
    2. Evaluate 8 behavioral/network signals
    3. Evaluate 7 deterministic financial rules
    4. Run ML anomaly inference
    5. Compute unified composite risk score & decision
    6. Generate AI investigation dossier (or deterministic fallback)
    7. Persist all artifacts, review queue routing, and audit log
    """
    prefix = "SIM" if is_simulated else "TXN"
    tx_id = f"{prefix}-{uuid.uuid4().hex[:8].upper()}"

    cust = db.query(Customer).filter(Customer.customer_id == customer_id).first()
    if not cust:
        is_trusted_preset = scenario_id in {"SCENARIO_NORMAL", "SCENARIO_LEGITIMATE_HIGH_VAL"}
        default_device = (
            device_id
            if is_trusted_preset or not is_simulated
            else "DEV-PRIMARY-01"
        )
        default_location = (
            f"{location_city}, {location_country}"
            if is_trusted_preset or not is_simulated
            else ("San Francisco, US" if location_country.upper() == "US" else "New York, US")
        )
        cust = Customer(
            customer_id=customer_id,
            name=f"{'[SIM] ' if is_simulated else ''}Customer {customer_id}",
            email=f"{customer_id.lower()}@example.invalid",
            account_age_days=customer_account_age_days,
            baseline_avg_amount=customer_baseline_avg_amount,
            default_device=default_device,
            default_location=default_location,
            risk_tier="VIP" if "VIP" in customer_id.upper() else "LOW",
        )
        db.add(cust)
        db.commit()
        db.refresh(cust)

    eval_baseline = customer_baseline_avg_amount if use_submitted_customer_profile else cust.baseline_avg_amount
    eval_age_days = customer_account_age_days if use_submitted_customer_profile else cust.account_age_days

    # STEP 1: Signal Engine
    signal_score, signals = risk_engine.evaluate_signals(
        amount=amount,
        baseline_avg_amount=eval_baseline,
        velocity_last_24h=velocity_last_24h,
        device_id=device_id,
        default_device=cust.default_device or "",
        location_city=location_city,
        location_country=location_country,
        default_location=cust.default_location or "",
        failed_attempts_24h=failed_attempts_24h,
        account_age_days=eval_age_days,
        payment_method=payment_method,
        ip_address=ip_address,
    )

    # STEP 2: Deterministic Rule Engine
    rules = rule_engine.evaluate_rules(
        amount=amount,
        baseline_avg_amount=eval_baseline,
        velocity_last_24h=velocity_last_24h,
        device_id=device_id,
        default_device=cust.default_device or "",
        location_city=location_city,
        location_country=location_country,
        default_location=cust.default_location or "",
        failed_attempts_24h=failed_attempts_24h,
        account_age_days=eval_age_days,
        ip_address=ip_address,
    )

    # STEP 3: ML Anomaly Classifier
    is_new_dev = bool(cust.default_device and device_id != cust.default_device)
    curr_loc = f"{location_city}, {location_country}"
    is_new_loc = bool(cust.default_location and curr_loc.lower() != cust.default_location.lower())
    is_proxy = any(ip_address.startswith(p) for p in SUSPICIOUS_IP_PREFIXES)

    ml_score, ml_importances = ml_engine.predict_anomaly(
        amount=amount,
        baseline_avg_amount=eval_baseline,
        velocity_last_24h=velocity_last_24h,
        failed_attempts_24h=failed_attempts_24h,
        is_new_device=is_new_dev,
        is_new_location=is_new_loc,
        account_age_days=eval_age_days,
        is_proxy_ip=is_proxy,
    )

    # STEP 4: Unified Composite Score & Decision
    overall_score, score_breakdown = risk_engine.calculate_composite_score(
        signal_score=signal_score,
        ml_score=ml_score,
        rules=rules,
    )
    risk_level, decision, confidence = get_risk_level_and_decision(overall_score)

    # STEP 5: AI Investigation (or Deterministic Fallback)
    tx_dict = {
        "transaction_id": tx_id,
        "amount": amount,
        "currency": currency,
        "merchant_name": merchant_name,
        "payment_method": payment_method,
        "device_id": device_id,
        "location_city": location_city,
        "location_country": location_country,
        "ip_address": ip_address,
        "velocity_last_24h": velocity_last_24h,
        "failed_attempts_24h": failed_attempts_24h,
    }
    cust_dict = {
        "customer_id": cust.customer_id,
        "account_age_days": eval_age_days,
        "baseline_avg_amount": eval_baseline,
        "default_device": cust.default_device,
        "default_location": cust.default_location,
    }

    investigation_res = await ai_investigator.investigate_transaction(
        tx_dict,
        cust_dict,
        overall_score,
        risk_level,
        decision,
        confidence,
        signals,
        rules,
        ml_score,
        ml_importances,
    )

    # STEP 6: Persist to Database
    new_tx = Transaction(
        transaction_id=tx_id,
        amount=amount,
        currency=currency,
        customer_id=cust.customer_id,
        merchant_name=merchant_name,
        payment_method=payment_method,
        device_id=device_id,
        ip_address=ip_address,
        location_city=location_city,
        location_country=location_country,
        velocity_last_24h=velocity_last_24h,
        failed_attempts_24h=failed_attempts_24h,
        risk_score=overall_score,
        risk_level=risk_level,
        decision=decision,
        confidence=confidence,
        is_simulated=is_simulated,
    )
    db.add(new_tx)
    db.flush()

    for s in signals:
        db.add(RiskSignal(
            transaction_id=tx_id,
            signal_name=s.signal_name,
            category=s.category,
            severity=s.severity,
            contribution_score=s.contribution_score,
            description=s.description,
        ))

    for r in rules:
        db.add(RuleExecution(
            transaction_id=tx_id,
            rule_code=r.rule_code,
            rule_name=r.rule_name,
            category=r.category,
            severity=r.severity,
            triggered=r.triggered,
            description=r.description,
        ))

    db.add(RiskAssessment(
        transaction_id=tx_id,
        overall_score=overall_score,
        risk_level=risk_level,
        decision=decision,
        confidence=confidence,
        ml_anomaly_score=ml_score,
        ml_feature_importances=ml_importances,
    ))

    db.add(Investigation(
        transaction_id=tx_id,
        summary=investigation_res.summary,
        risk_level=investigation_res.risk_level,
        recommended_action=investigation_res.recommended_action,
        confidence=investigation_res.confidence,
        evidence_json=investigation_res.evidence,
        recommended_next_step=investigation_res.recommended_next_step,
        limitations_json=investigation_res.limitations,
        is_fallback=investigation_res.is_fallback,
    ))

    if decision in ["REVIEW", "BLOCK"]:
        db.add(ReviewQueueItem(
            transaction_id=tx_id,
            status="PENDING",
            assigned_to="Risk Analyst Queue",
        ))

    trig_rules_str = ", ".join([r.rule_name for r in rules if r.triggered]) or "None"
    db.add(AuditLog(
        transaction_id=tx_id,
        event_type="TRANSACTION_ANALYZED",
        actor=actor_name,
        risk_score=overall_score,
        triggered_rules_summary=trig_rules_str,
        ml_score=ml_score,
        ai_decision=investigation_res.recommended_action,
        ai_confidence=investigation_res.confidence,
        final_decision=decision,
        notes=(
            f"Evaluation complete (Signals={signal_score}, ML={ml_score}, "
            f"RuleBoost={score_breakdown['rule_boost']}, PolicyFloor={score_breakdown['policy_floor_applied'] or 'None'}). "
            f"Fallback: {investigation_res.is_fallback}"
        ),
        system_version=settings.SYSTEM_VERSION,
    ))

    db.commit()
    db.refresh(new_tx)

    return DetailedInvestigationResponse(
        transaction=TransactionResponse.model_validate(new_tx),
        risk_score=overall_score,
        risk_level=risk_level,
        decision=decision,
        confidence=confidence,
        ml_anomaly_score=ml_score,
        ml_feature_importances=ml_importances,
        score_breakdown=score_breakdown,
        signals=signals,
        rules=rules,
        investigation=investigation_res,
    )
