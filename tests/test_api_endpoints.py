import sys
import os
import pytest
from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app

client = TestClient(app)

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "RiskPilot AI"


def test_dashboard_api():
    response = client.get("/api/dashboard")
    assert response.status_code == 200
    data = response.json()
    assert "total_transactions" in data
    assert "fraud_rate" in data
    assert "recent_suspicious" in data


def test_transactions_api():
    response = client.get("/api/transactions?limit=5")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) <= 5


def test_simulation_api():
    payload = {
        "scenario_id": "SCENARIO_SUSPICIOUS_HIGH_VAL",
        "amount": 4850.00,
        "currency": "USD",
        "customer_id": "CUST-TEST-SIM",
        "merchant_name": "Test Merchant",
        "payment_method": "CREDIT_CARD",
        "device_id": "DEV-TEST",
        "ip_address": "185.220.101.5",
        "location_city": "Bucharest",
        "location_country": "RO",
        "velocity_last_24h": 4,
        "failed_attempts_24h": 2,
        "customer_account_age_days": 10,
        "customer_baseline_avg_amount": 100.0
    }
    response = client.post("/api/simulate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "transaction" in data
    assert data["decision"] in ["REVIEW", "BLOCK"]
    assert len(data["signals"]) > 0
    assert "summary" in data["investigation"]


def test_audit_logs_api():
    response = client.get("/api/audit-logs?limit=10")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
