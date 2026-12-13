import datetime
import random
from typing import Dict, Any
from sqlalchemy.orm import Session

from app.db.models import (
    Customer,
    Transaction,
    RiskAssessment,
    RiskSignal,
    RuleExecution,
    Investigation,
    ReviewQueueItem,
    AuditLog,
)
from app.services.risk_engine import RiskEngine, get_risk_level_and_decision
from app.services.rule_engine import RuleEngine
from app.services.ml_engine import MLEngine
from app.services.ai_investigator import AIInvestigator


def seed_demo_data_if_empty(db: Session, num_transactions: int = 40, random_seed: int = 42) -> Dict[str, Any]:
    """
    Idempotently seeds clearly labeled synthetic demo records ONLY when the database is empty.
    Never modifies or inserts into a non-empty database.
    """
    existing_tx = db.query(Transaction).first()
    existing_cust = db.query(Customer).first()
    if existing_tx is not None or existing_cust is not None:
        return {"seeded": False, "reason": "database_not_empty"}

    rng = random.Random(random_seed)
    risk_eng = RiskEngine()
    rule_eng = RuleEngine()
    ml_eng = MLEngine()
    ai_eng = AIInvestigator()

    customers_data = [
        {"customer_id": "DEMO-CUST-1001", "name": "[DEMO] Elena Rostova", "email": "demo.elena@example.invalid", "age": 240, "baseline": 85.0, "device": "DEV-IPHONE-14", "loc": "San Francisco, US"},
        {"customer_id": "DEMO-CUST-1002", "name": "[DEMO] Marcus Vance", "email": "demo.marcus@example.invalid", "age": 180, "baseline": 140.0, "device": "DEV-MACBOOK-PRO", "loc": "New York, US"},
        {"customer_id": "DEMO-CUST-1003", "name": "[DEMO] Aisha Patel", "email": "demo.aisha@example.invalid", "age": 420, "baseline": 220.0, "device": "DEV-PIXEL-8", "loc": "London, GB"},
        {"customer_id": "DEMO-CUST-1004", "name": "[DEMO] Liam O'Connor", "email": "demo.liam@example.invalid", "age": 15, "baseline": 45.0, "device": "DEV-S23-ULTRA", "loc": "Dublin, IE"},
        {"customer_id": "DEMO-CUST-1005", "name": "[DEMO] Sofia Chen", "email": "demo.sofia@example.invalid", "age": 310, "baseline": 500.0, "device": "DEV-DELL-XPS", "loc": "Toronto, CA"},
        {"customer_id": "DEMO-CUST-VIP-001", "name": "[DEMO] Sterling Enterprise Corp", "email": "demo.finance@example.invalid", "age": 520, "baseline": 8500.0, "device": "DEV-ENTERPRISE-SERVER", "loc": "New York, US"},
    ]

    cust_objs = {}
    for c in customers_data:
        cust = Customer(
            customer_id=c["customer_id"],
            name=c["name"],
            email=c["email"],
            account_age_days=c["age"],
            baseline_avg_amount=c["baseline"],
            default_device=c["device"],
            default_location=c["loc"],
            risk_tier="VIP" if "VIP" in c["customer_id"] else "LOW",
        )
        db.add(cust)
        cust_objs[c["customer_id"]] = cust
    db.flush()

    merchants = [
        "Demo Cloud Services",
        "Demo Electronics Store",
        "Demo Digital Checkout",
        "Demo Ride Share",
        "Demo Travel Air",
        "Demo Retail Mart",
    ]
    cities_foreign = ["Bucharest, RO", "Kyiv, UA", "Frankfurt, DE", "Lagos, NG", "Singapore, SG"]
    now = datetime.datetime.utcnow()

    for i in range(num_transactions):
        cust_id = rng.choice(list(cust_objs.keys()))
        cust = cust_objs[cust_id]
        roll = rng.random()

        if roll < 0.72:
            amount = round(rng.uniform(0.4, 1.4) * cust.baseline_avg_amount, 2)
            device_id = cust.default_device
            city, country = cust.default_location.split(", ")
            ip_addr = f"64.233.{rng.randint(10, 250)}.{rng.randint(1, 250)}"
            velocity = rng.randint(1, 2)
            failed_attempts = 0
            pm = rng.choice(["CREDIT_CARD", "APPLE_PAY", "DEBIT_CARD"])
        elif roll < 0.88:
            amount = round(rng.uniform(2.8, 6.0) * cust.baseline_avg_amount, 2)
            device_id = f"DEV-NEW-{rng.randint(1000, 9999)}"
            city, country = rng.choice(cities_foreign).split(", ")
            ip_addr = f"185.220.{rng.randint(10, 250)}.{rng.randint(1, 250)}"
            velocity = rng.randint(3, 5)
            failed_attempts = rng.randint(1, 2)
            pm = rng.choice(["CREDIT_CARD", "PREPAID_CARD"])
        else:
            amount = round(rng.uniform(7.0, 15.0) * cust.baseline_avg_amount, 2)
            device_id = f"DEV-SUSPECT-{rng.randint(1000, 9999)}"
            city, country = "Bucharest", "RO"
            ip_addr = f"193.218.{rng.randint(10, 250)}.{rng.randint(1, 250)}"
            velocity = rng.randint(6, 12)
            failed_attempts = rng.randint(3, 6)
            pm = "PREPAID_CARD"

        days_ago = rng.uniform(0, 6.8)
        tx_time = now - datetime.timedelta(days=days_ago)
        tx_id = f"DEMO-TXN-{10000 + i}"
        merchant = rng.choice(merchants)

        signal_score, signals = risk_eng.evaluate_signals(
            amount=amount,
            baseline_avg_amount=cust.baseline_avg_amount,
            velocity_last_24h=velocity,
            device_id=device_id,
            default_device=cust.default_device,
            location_city=city,
            location_country=country,
            default_location=cust.default_location,
            failed_attempts_24h=failed_attempts,
            account_age_days=cust.account_age_days,
            payment_method=pm,
            ip_address=ip_addr,
        )

        rules = rule_eng.evaluate_rules(
            amount=amount,
            baseline_avg_amount=cust.baseline_avg_amount,
            velocity_last_24h=velocity,
            device_id=device_id,
            default_device=cust.default_device,
            location_city=city,
            location_country=country,
            default_location=cust.default_location,
            failed_attempts_24h=failed_attempts,
            account_age_days=cust.account_age_days,
            ip_address=ip_addr,
        )

        is_new_dev = bool(cust.default_device and device_id != cust.default_device)
        is_new_loc = bool(cust.default_location and f"{city}, {country}".lower() != cust.default_location.lower())
        is_proxy = any(ip_addr.startswith(p) for p in ["185.220.", "193.218.", "45.154.", "194.26."])

        ml_score, ml_importances = ml_eng.predict_anomaly(
            amount=amount,
            baseline_avg_amount=cust.baseline_avg_amount,
            velocity_last_24h=velocity,
            failed_attempts_24h=failed_attempts,
            is_new_device=is_new_dev,
            is_new_location=is_new_loc,
            account_age_days=cust.account_age_days,
            is_proxy_ip=is_proxy,
        )

        score, breakdown = risk_eng.calculate_composite_score(signal_score, ml_score, rules)
        level, decision, confidence = get_risk_level_and_decision(score)

        db.add(Transaction(
            transaction_id=tx_id,
            timestamp=tx_time,
            amount=amount,
            currency="USD",
            customer_id=cust.customer_id,
            merchant_name=merchant,
            payment_method=pm,
            device_id=device_id,
            ip_address=ip_addr,
            location_city=city,
            location_country=country,
            velocity_last_24h=velocity,
            failed_attempts_24h=failed_attempts,
            risk_score=score,
            risk_level=level,
            decision=decision,
            confidence=confidence,
            is_simulated=True,
        ))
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
            overall_score=score,
            risk_level=level,
            decision=decision,
            confidence=confidence,
            ml_anomaly_score=ml_score,
            ml_feature_importances=ml_importances,
        ))

        tx_dict = {
            "transaction_id": tx_id, "amount": amount, "currency": "USD", "merchant_name": merchant,
            "payment_method": pm, "device_id": device_id, "location_city": city, "location_country": country,
            "ip_address": ip_addr, "velocity_last_24h": velocity, "failed_attempts_24h": failed_attempts,
        }
        cust_dict = {
            "customer_id": cust.customer_id, "account_age_days": cust.account_age_days,
            "baseline_avg_amount": cust.baseline_avg_amount, "default_device": cust.default_device,
            "default_location": cust.default_location,
        }
        fallback_inv = ai_eng._generate_deterministic_fallback(
            tx_dict, cust_dict, score, level, decision, confidence, signals, rules, ml_score
        )
        db.add(Investigation(
            transaction_id=tx_id,
            summary=fallback_inv.summary,
            risk_level=fallback_inv.risk_level,
            recommended_action=fallback_inv.recommended_action,
            confidence=fallback_inv.confidence,
            evidence_json=fallback_inv.evidence,
            recommended_next_step=fallback_inv.recommended_next_step,
            limitations_json=fallback_inv.limitations,
            is_fallback=True,
        ))

        if decision in ["REVIEW", "BLOCK"]:
            status = rng.choice(["PENDING", "APPROVED", "BLOCKED"]) if days_ago > 1.0 else "PENDING"
            db.add(ReviewQueueItem(
                transaction_id=tx_id,
                status=status,
                reviewer_decision=status if status != "PENDING" else None,
                reviewer_notes=f"[DEMO DATA] Flagged for investigation. Risk score: {score}/100." if status != "PENDING" else None,
                assigned_to="Demo Risk Ops",
                reviewed_at=tx_time + datetime.timedelta(minutes=15) if status != "PENDING" else None,
            ))

        trig_str = ", ".join([r.rule_name for r in rules if r.triggered]) or "None"
        db.add(AuditLog(
            transaction_id=tx_id,
            timestamp=tx_time,
            event_type="TRANSACTION_ANALYZED",
            actor="RiskPilot Demo Seeder",
            risk_score=score,
            triggered_rules_summary=trig_str,
            ml_score=ml_score,
            ai_decision=decision,
            ai_confidence=confidence,
            final_decision=decision,
            notes=(
                f"[DEMO DATA] Initial synthetic demo evaluation "
                f"(Signals={signal_score}, ML={ml_score}, RuleBoost={breakdown['rule_boost']}, "
                f"PolicyFloor={breakdown['policy_floor_applied'] or 'None'})."
            ),
            system_version="1.0.0-sandbox",
        ))

    db.commit()
    return {"seeded": True, "transactions": num_transactions, "customers": len(customers_data)}
