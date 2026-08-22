import sys
import os
import pytest
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.ai_investigator import AIInvestigator
from app.schemas.schemas import RiskSignalSchema, RuleExecutionSchema

@pytest.mark.asyncio
async def test_deterministic_fallback_investigator():
    investigator = AIInvestigator()
    # Force blank API key to test fallback
    investigator.api_key = ""

    tx_data = {
        "transaction_id": "TXN-TEST-001",
        "amount": 2500.0,
        "currency": "USD",
        "merchant_name": "Test Merchant",
        "payment_method": "CREDIT_CARD",
        "device_id": "DEV-NEW",
        "location_city": "Bucharest",
        "location_country": "RO",
        "ip_address": "185.220.101.5",
        "velocity_last_24h": 4,
        "failed_attempts_24h": 2
    }
    cust_data = {
        "customer_id": "CUST-001",
        "account_age_days": 15,
        "baseline_avg_amount": 100.0,
        "default_device": "DEV-OLD",
        "default_location": "San Francisco, US"
    }

    signals = [
        RiskSignalSchema(
            signal_name="Amount Anomaly", category="BEHAVIORAL", severity="HIGH",
            contribution_score=15.0, description="25x spend spike."
        )
    ]
    rules = [
        RuleExecutionSchema(
            rule_code="RULE_HIGH_AMOUNT_HISTORICAL", rule_name="Extreme Amount Anomaly",
            category="AMOUNT", severity="HIGH", triggered=True, description="Amount spike"
        )
    ]

    result = await investigator.investigate_transaction(
        tx_data, cust_data, 78.5, "HIGH", "REVIEW", 91.0, signals, rules, 72.0, {}
    )

    assert result.is_fallback is True
    assert result.recommended_action == "REVIEW"
    assert len(result.evidence) > 0
    assert "AI investigation unavailable" in result.limitations[0]
