import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.risk_engine import RiskEngine, get_risk_level_and_decision

def test_risk_signal_evaluation_normal():
    engine = RiskEngine()
    score, signals = engine.evaluate_signals(
        amount=50.0,
        baseline_avg_amount=60.0,
        velocity_last_24h=1,
        device_id="DEV-001",
        default_device="DEV-001",
        location_city="San Francisco",
        location_country="US",
        default_location="San Francisco, US",
        failed_attempts_24h=0,
        account_age_days=100,
        payment_method="CREDIT_CARD",
        ip_address="64.233.160.1"
    )

    assert score < 30.0
    level, decision, confidence = get_risk_level_and_decision(score)
    assert level == "LOW"
    assert decision == "APPROVE"
    assert len(signals) == 8


def test_risk_signal_evaluation_anomaly():
    engine = RiskEngine()
    score, signals = engine.evaluate_signals(
        amount=5000.0,
        baseline_avg_amount=100.0,
        velocity_last_24h=8,
        device_id="DEV-UNKNOWN",
        default_device="DEV-TRUSTED",
        location_city="Bucharest",
        location_country="RO",
        default_location="San Francisco, US",
        failed_attempts_24h=4,
        account_age_days=5,
        payment_method="PREPAID_CARD",
        ip_address="185.220.101.5"
    )

    assert score >= 75.0
    level, decision, confidence = get_risk_level_and_decision(score)
    assert level in ["HIGH", "CRITICAL"]
    assert decision in ["REVIEW", "BLOCK"]
