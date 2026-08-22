import os
import sys
import random
import datetime
import uuid

# Add backend directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from app.db.database import engine, Base, SessionLocal
from app.db.models import Customer, Transaction, RiskAssessment, RiskSignal, RuleExecution, Investigation, ReviewQueueItem, AuditLog
from app.services.risk_engine import RiskEngine, get_risk_level_and_decision
from app.services.rule_engine import RuleEngine
from app.services.ml_engine import MLEngine
from app.services.ai_investigator import AIInvestigator

def seed_database():
    print("Recreating database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    risk_eng = RiskEngine()
    rule_eng = RuleEngine()
    ml_eng = MLEngine()
    ai_eng = AIInvestigator()

    # 1. Seed Customers
    print("Seeding customer profiles...")
    customers_data = [
        {"customer_id": "CUST-1001", "name": "Elena Rostova", "email": "elena.r@example.com", "age": 240, "baseline": 85.0, "device": "DEV-IPHONE-14", "loc": "San Francisco, US"},
        {"customer_id": "CUST-1002", "name": "Marcus Vance", "email": "marcus.v@example.com", "age": 180, "baseline": 140.0, "device": "DEV-MACBOOK-PRO", "loc": "New York, US"},
        {"customer_id": "CUST-1003", "name": "Aisha Patel", "email": "aisha.p@example.com", "age": 420, "baseline": 220.0, "device": "DEV-PIXEL-8", "loc": "London, GB"},
        {"customer_id": "CUST-1004", "name": "Liam O'Connor", "email": "liam.oc@example.com", "age": 15, "baseline": 45.0, "device": "DEV-S23-ULTRA", "loc": "Dublin, IE"},
        {"customer_id": "CUST-1005", "name": "Sofia Chen", "email": "sofia.c@example.com", "age": 310, "baseline": 500.0, "device": "DEV-DELL-XPS", "loc": "Toronto, CA"},
        {"customer_id": "CUST-VIP-001", "name": "Sterling Enterprise Corp", "email": "finance@sterling.com", "age": 520, "baseline": 8500.0, "device": "DEV-ENTERPRISE-SERVER", "loc": "New York, US"}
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
            risk_tier="VIP" if "VIP" in c["customer_id"] else "LOW"
        )
        db.add(cust)
        cust_objs[c["customer_id"]] = cust
    db.commit()

    # Merchants & Payment Methods
    merchants = ["Amazon Web Services", "Apple Store", "Stripe Checkout", "Uber Technologies", "Delta Air Lines", "Target Commerce", "Best Buy Direct", "Sephora Beauty"]
    payment_methods = ["CREDIT_CARD", "DEBIT_CARD", "APPLE_PAY", "GOOGLE_PAY", "BANK_TRANSFER", "PREPAID_CARD"]
    cities_us = ["San Francisco, US", "New York, US", "Austin, US", "Chicago, US", "Seattle, US"]
    cities_foreign = ["Bucharest, RO", "Kyiv, UA", "Frankfurt, DE", "Lagos, NG", "Singapore, SG"]

    print("Generating 105 realistic transaction records...")
    now = datetime.datetime.utcnow()

    transactions_batch = []
    for i in range(105):
        cust_id = random.choice(list(cust_objs.keys()))
        cust = cust_objs[cust_id]
        
        # Determine risk profile for transaction (80% normal, 12% suspicious, 8% critical)
        roll = random.random()

        if roll < 0.78:
            # Normal Transaction
            amount = round(random.uniform(0.4, 1.4) * cust.baseline_avg_amount, 2)
            device_id = cust.default_device
            loc_parts = cust.default_location.split(", ")
            city, country = loc_parts[0], loc_parts[1]
            ip_addr = f"64.233.{random.randint(10,250)}.{random.randint(1,250)}"
            velocity = random.randint(1, 2)
            failed_attempts = 0
            pm = random.choice(["CREDIT_CARD", "APPLE_PAY", "DEBIT_CARD"])
        elif roll < 0.90:
            # Suspicious / Elevated Risk
            amount = round(random.uniform(2.8, 6.0) * cust.baseline_avg_amount, 2)
            device_id = f"DEV-NEW-{random.randint(1000, 9999)}"
            city, country = random.choice(cities_foreign).split(", ")
            ip_addr = f"185.220.{random.randint(10,250)}.{random.randint(1,250)}"
            velocity = random.randint(3, 5)
            failed_attempts = random.randint(1, 2)
            pm = random.choice(["CREDIT_CARD", "PREPAID_CARD"])
        else:
            # Critical Risk Attack
            amount = round(random.uniform(7.0, 15.0) * cust.baseline_avg_amount, 2)
            device_id = f"DEV-SUSPECT-{random.randint(1000, 9999)}"
            city, country = "Bucharest", "RO"
            ip_addr = f"193.218.{random.randint(10,250)}.{random.randint(1,250)}"
            velocity = random.randint(6, 12)
            failed_attempts = random.randint(3, 6)
            pm = "PREPAID_CARD"

        # Timestamp distributed over past 7 days
        days_ago = random.uniform(0, 6.8)
        tx_time = now - datetime.timedelta(days=days_ago)

        tx_id = f"TXN-{10000 + i}"
        merchant = random.choice(merchants)

        # Pipeline Analysis
        score, signals = risk_eng.evaluate_signals(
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
            ip_address=ip_addr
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
            ip_address=ip_addr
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
            is_proxy_ip=is_proxy
        )

        level, decision, confidence = get_risk_level_and_decision(score)

        # Create Transaction
        tx = Transaction(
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
            is_simulated=False
        )
        db.add(tx)
        db.flush()

        # Add Signals & Rules
        for s in signals:
            db.add(RiskSignal(
                transaction_id=tx_id,
                signal_name=s.signal_name,
                category=s.category,
                severity=s.severity,
                contribution_score=s.contribution_score,
                description=s.description
            ))

        for r in rules:
            db.add(RuleExecution(
                transaction_id=tx_id,
                rule_code=r.rule_code,
                rule_name=r.rule_name,
                category=r.category,
                severity=r.severity,
                triggered=r.triggered,
                description=r.description
            ))

        db.add(RiskAssessment(
            transaction_id=tx_id,
            overall_score=score,
            risk_level=level,
            decision=decision,
            confidence=confidence,
            ml_anomaly_score=ml_score,
            ml_feature_importances=ml_importances
        ))

        # Add Deterministic Investigation
        tx_dict = {
            "transaction_id": tx_id, "amount": amount, "currency": "USD", "merchant_name": merchant,
            "payment_method": pm, "device_id": device_id, "location_city": city, "location_country": country,
            "ip_address": ip_addr, "velocity_last_24h": velocity, "failed_attempts_24h": failed_attempts
        }
        cust_dict = {
            "customer_id": cust.customer_id, "account_age_days": cust.account_age_days,
            "baseline_avg_amount": cust.baseline_avg_amount, "default_device": cust.default_device,
            "default_location": cust.default_location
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
            is_fallback=True
        ))

        # Queue Items for REVIEW/BLOCK
        if decision in ["REVIEW", "BLOCK"]:
            status = random.choice(["PENDING", "APPROVED", "BLOCKED"]) if days_ago > 1.0 else "PENDING"
            db.add(ReviewQueueItem(
                transaction_id=tx_id,
                status=status,
                reviewer_decision=status if status != "PENDING" else None,
                reviewer_notes=f"Flagged for manual investigation. Evaluated risk score: {score}/100." if status != "PENDING" else None,
                assigned_to="Senior Risk Ops",
                reviewed_at=tx_time + datetime.timedelta(minutes=15) if status != "PENDING" else None
            ))

        # Audit Logs
        trig_str = ", ".join([r.rule_name for r in rules if r.triggered]) or "None"
        db.add(AuditLog(
            transaction_id=tx_id,
            timestamp=tx_time,
            event_type="TRANSACTION_ANALYZED",
            actor="RiskPilot System Engine",
            risk_score=score,
            triggered_rules_summary=trig_str,
            ml_score=ml_score,
            ai_decision=decision,
            ai_confidence=confidence,
            final_decision=decision,
            notes="Initial automated risk evaluation completed.",
            system_version="1.0.0-sandbox"
        ))

    db.commit()
    db.close()
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_database()
