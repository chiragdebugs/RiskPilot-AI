import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.db.database import get_db
from app.db.models import Transaction, Customer, RiskAssessment, RiskSignal, RuleExecution, Investigation, ReviewQueueItem, AuditLog
from app.schemas.schemas import SimulationRequest, DetailedInvestigationResponse, TransactionResponse, RiskSignalSchema, RuleExecutionSchema
from app.services.risk_engine import RiskEngine, get_risk_level_and_decision
from app.services.rule_engine import RuleEngine
from app.services.ml_engine import MLEngine
from app.services.ai_investigator import AIInvestigator

router = APIRouter(prefix="/api/simulate", tags=["Simulation"])

risk_engine = RiskEngine()
rule_engine = RuleEngine()
ml_engine = MLEngine()
ai_investigator = AIInvestigator()

PREDEFINED_SCENARIOS = {
    "SCENARIO_NORMAL": SimulationRequest(
        scenario_id="SCENARIO_NORMAL",
        amount=65.00,
        currency="USD",
        customer_id="CUST-1042",
        merchant_name="Blue Bottle Coffee",
        payment_method="APPLE_PAY",
        device_id="DEV-IPHONE-15-PRO",
        ip_address="172.56.21.89",
        location_city="San Francisco",
        location_country="US",
        velocity_last_24h=1,
        failed_attempts_24h=0,
        customer_account_age_days=180,
        customer_baseline_avg_amount=70.0
    ),
    "SCENARIO_SUSPICIOUS_HIGH_VAL": SimulationRequest(
        scenario_id="SCENARIO_SUSPICIOUS_HIGH_VAL",
        amount=4850.00,
        currency="USD",
        customer_id="CUST-9021",
        merchant_name="Luxury Watch Exchange",
        payment_method="CREDIT_CARD",
        device_id="DEV-UNKNOWN-9921",
        ip_address="185.220.101.5",
        location_city="Bucharest",
        location_country="RO",
        velocity_last_24h=2,
        failed_attempts_24h=0,
        customer_account_age_days=30,
        customer_baseline_avg_amount=120.0
    ),
    "SCENARIO_RAPID_VELOCITY": SimulationRequest(
        scenario_id="SCENARIO_RAPID_VELOCITY",
        amount=890.00,
        currency="USD",
        customer_id="CUST-4410",
        merchant_name="Digital Gift Cards Direct",
        payment_method="DEBIT_CARD",
        device_id="DEV-MACBOOK-AIR",
        ip_address="193.218.45.12",
        location_city="Kyiv",
        location_country="UA",
        velocity_last_24h=9,
        failed_attempts_24h=1,
        customer_account_age_days=15,
        customer_baseline_avg_amount=95.0
    ),
    "SCENARIO_FAILED_ATTEMPTS": SimulationRequest(
        scenario_id="SCENARIO_FAILED_ATTEMPTS",
        amount=1450.00,
        currency="USD",
        customer_id="CUST-7723",
        merchant_name="TechSuperstore Online",
        payment_method="CREDIT_CARD",
        device_id="DEV-ANDROID-S24",
        ip_address="194.26.29.110",
        location_city="Frankfurt",
        location_country="DE",
        velocity_last_24h=4,
        failed_attempts_24h=3,
        customer_account_age_days=45,
        customer_baseline_avg_amount=200.0
    ),
    "SCENARIO_LEGITIMATE_HIGH_VAL": SimulationRequest(
        scenario_id="SCENARIO_LEGITIMATE_HIGH_VAL",
        amount=8500.00,
        currency="USD",
        customer_id="CUST-VIP-001",
        merchant_name="SaaS Enterprise Cloud Billing",
        payment_method="CORPORATE_WIRE",
        device_id="DEV-VIP-WORKSTATION",
        ip_address="64.233.160.1",
        location_city="New York",
        location_country="US",
        velocity_last_24h=1,
        failed_attempts_24h=0,
        customer_account_age_days=400,
        customer_baseline_avg_amount=7800.0
    )
}


@router.post("", response_model=DetailedInvestigationResponse)
async def run_simulation(req: SimulationRequest, db: Session = Depends(get_db)):
    # If scenario_id is provided, load predefined scenario parameters
    if req.scenario_id and req.scenario_id in PREDEFINED_SCENARIOS:
        scenario_data = PREDEFINED_SCENARIOS[req.scenario_id]
        req = scenario_data

    # Generate unique transaction ID
    sim_tx_id = f"SIM-{uuid.uuid4().hex[:8].upper()}"

    # Get or create customer record
    cust = db.query(Customer).filter(Customer.customer_id == req.customer_id).first()
    if not cust:
        cust = Customer(
            customer_id=req.customer_id,
            name=f"Customer {req.customer_id}",
            email=f"{req.customer_id.lower()}@example.com",
            account_age_days=req.customer_account_age_days,
            baseline_avg_amount=req.customer_baseline_avg_amount,
            default_device="DEV-TRUSTED-DEFAULT" if "VIP" in req.customer_id or "NORMAL" in (req.scenario_id or "") else "DEV-PRIMARY-01",
            default_location="San Francisco, US" if "US" in req.location_country else "New York, US"
        )
        db.add(cust)
        db.commit()
        db.refresh(cust)

    # STEP 1: Risk Engine Signal Evaluation
    overall_score, signals = risk_engine.evaluate_signals(
        amount=req.amount,
        baseline_avg_amount=cust.baseline_avg_amount,
        velocity_last_24h=req.velocity_last_24h,
        device_id=req.device_id,
        default_device=cust.default_device,
        location_city=req.location_city,
        location_country=req.location_country,
        default_location=cust.default_location,
        failed_attempts_24h=req.failed_attempts_24h,
        account_age_days=cust.account_age_days,
        payment_method=req.payment_method,
        ip_address=req.ip_address
    )

    # STEP 2: Deterministic Rule Engine
    rules = rule_engine.evaluate_rules(
        amount=req.amount,
        baseline_avg_amount=cust.baseline_avg_amount,
        velocity_last_24h=req.velocity_last_24h,
        device_id=req.device_id,
        default_device=cust.default_device,
        location_city=req.location_city,
        location_country=req.location_country,
        default_location=cust.default_location,
        failed_attempts_24h=req.failed_attempts_24h,
        account_age_days=cust.account_age_days,
        ip_address=req.ip_address
    )

    # STEP 3: ML Anomaly Detector
    is_new_dev = bool(cust.default_device and req.device_id != cust.default_device)
    curr_loc = f"{req.location_city}, {req.location_country}"
    is_new_loc = bool(cust.default_location and curr_loc.lower() != cust.default_location.lower())
    is_proxy = any(req.ip_address.startswith(p) for p in ["185.220.", "193.218.", "45.154.", "194.26."])

    ml_score, ml_importances = ml_engine.predict_anomaly(
        amount=req.amount,
        baseline_avg_amount=cust.baseline_avg_amount,
        velocity_last_24h=req.velocity_last_24h,
        failed_attempts_24h=req.failed_attempts_24h,
        is_new_device=is_new_dev,
        is_new_location=is_new_loc,
        account_age_days=cust.account_age_days,
        is_proxy_ip=is_proxy
    )

    # Map Risk Score to Level, Decision, Confidence
    risk_level, decision, confidence = get_risk_level_and_decision(overall_score)

    # STEP 4: AI Investigator Execution (or Fallback)
    tx_dict = {
        "transaction_id": sim_tx_id,
        "amount": req.amount,
        "currency": req.currency,
        "merchant_name": req.merchant_name,
        "payment_method": req.payment_method,
        "device_id": req.device_id,
        "location_city": req.location_city,
        "location_country": req.location_country,
        "ip_address": req.ip_address,
        "velocity_last_24h": req.velocity_last_24h,
        "failed_attempts_24h": req.failed_attempts_24h
    }
    cust_dict = {
        "customer_id": cust.customer_id,
        "account_age_days": cust.account_age_days,
        "baseline_avg_amount": cust.baseline_avg_amount,
        "default_device": cust.default_device,
        "default_location": cust.default_location
    }

    investigation_res = await ai_investigator.investigate_transaction(
        tx_dict, cust_dict, overall_score, risk_level, decision, confidence, signals, rules, ml_score, ml_importances
    )

    # Save to DB
    new_tx = Transaction(
        transaction_id=sim_tx_id,
        amount=req.amount,
        currency=req.currency,
        customer_id=cust.customer_id,
        merchant_name=req.merchant_name,
        payment_method=req.payment_method,
        device_id=req.device_id,
        ip_address=req.ip_address,
        location_city=req.location_city,
        location_country=req.location_country,
        velocity_last_24h=req.velocity_last_24h,
        failed_attempts_24h=req.failed_attempts_24h,
        risk_score=overall_score,
        risk_level=risk_level,
        decision=decision,
        confidence=confidence,
        is_simulated=True
    )
    db.add(new_tx)
    db.flush()

    # DB Signals
    for s in signals:
        db.add(RiskSignal(
            transaction_id=sim_tx_id,
            signal_name=s.signal_name,
            category=s.category,
            severity=s.severity,
            contribution_score=s.contribution_score,
            description=s.description
        ))

    # DB Rules
    for r in rules:
        db.add(RuleExecution(
            transaction_id=sim_tx_id,
            rule_code=r.rule_code,
            rule_name=r.rule_name,
            category=r.category,
            severity=r.severity,
            triggered=r.triggered,
            description=r.description
        ))

    # DB Assessment
    db.add(RiskAssessment(
        transaction_id=sim_tx_id,
        overall_score=overall_score,
        risk_level=risk_level,
        decision=decision,
        confidence=confidence,
        ml_anomaly_score=ml_score,
        ml_feature_importances=ml_importances
    ))

    # DB Investigation
    db.add(Investigation(
        transaction_id=sim_tx_id,
        summary=investigation_res.summary,
        risk_level=investigation_res.risk_level,
        recommended_action=investigation_res.recommended_action,
        confidence=investigation_res.confidence,
        evidence_json=investigation_res.evidence,
        recommended_next_step=investigation_res.recommended_next_step,
        limitations_json=investigation_res.limitations,
        is_fallback=investigation_res.is_fallback
    ))

    # If REVIEW or BLOCK, add to Human Review Queue
    if decision in ["REVIEW", "BLOCK"]:
        db.add(ReviewQueueItem(
            transaction_id=sim_tx_id,
            status="PENDING",
            assigned_to="Risk Analyst Queue"
        ))

    # STEP 5: Create Audit Log Entry
    trig_rules_str = ", ".join([r.rule_name for r in rules if r.triggered]) or "None"
    db.add(AuditLog(
        transaction_id=sim_tx_id,
        event_type="TRANSACTION_ANALYZED",
        actor="RiskPilot Simulation Engine",
        risk_score=overall_score,
        triggered_rules_summary=trig_rules_str,
        ml_score=ml_score,
        ai_decision=investigation_res.recommended_action,
        ai_confidence=investigation_res.confidence,
        final_decision=decision,
        notes=f"Real-time evaluation complete. Fallback mode: {investigation_res.is_fallback}",
        system_version="1.0.0-sandbox"
    ))

    db.commit()

    return DetailedInvestigationResponse(
        transaction=TransactionResponse.model_validate(new_tx),
        risk_score=overall_score,
        risk_level=risk_level,
        decision=decision,
        confidence=confidence,
        ml_anomaly_score=ml_score,
        ml_feature_importances=ml_importances,
        signals=signals,
        rules=rules,
        investigation=investigation_res
    )
