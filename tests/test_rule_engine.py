import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.rule_engine import RuleEngine

def test_rule_engine_evaluations():
    engine = RuleEngine()
    rules = engine.evaluate_rules(
        amount=5000.0,
        baseline_avg_amount=100.0,
        velocity_last_24h=6,
        device_id="DEV-NEW-123",
        default_device="DEV-OLD-123",
        location_city="Bucharest",
        location_country="RO",
        default_location="New York, US",
        failed_attempts_24h=3,
        account_age_days=10,
        ip_address="185.220.101.5"
    )

    triggered_codes = [r.rule_code for r in rules if r.triggered]

    assert "RULE_HIGH_AMOUNT_HISTORICAL" in triggered_codes
    assert "RULE_RAPID_VELOCITY" in triggered_codes
    assert "RULE_NEW_DEVICE_HIGH_VAL" in triggered_codes
    assert "RULE_FAILED_ATTEMPTS_BEFORE_SUCCESS" in triggered_codes
    assert "RULE_PROXY_IP_DETECTED" in triggered_codes
    assert "RULE_MULTI_SIGNAL_ESCALATION" in triggered_codes
