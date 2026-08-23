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


def test_review_queue_and_decision_api():
    # 1. Create a simulated transaction that ends up in REVIEW or BLOCK
    payload = {
        "scenario_id": "SCENARIO_SUSPICIOUS_HIGH_VAL",
        "amount": 5500.00,
        "currency": "USD",
        "customer_id": "CUST-TEST-REVIEW",
        "merchant_name": "Test Merchant",
        "payment_method": "CREDIT_CARD",
        "device_id": "DEV-REVIEW-1",
        "ip_address": "185.220.101.5",
        "location_city": "Bucharest",
        "location_country": "RO",
        "velocity_last_24h": 4,
        "failed_attempts_24h": 2,
        "customer_account_age_days": 10,
        "customer_baseline_avg_amount": 100.0
    }
    sim_res = client.post("/api/simulate", json=payload)
    assert sim_res.status_code == 200
    tx_data = sim_res.json()["transaction"]
    tx_id = tx_data["transaction_id"]

    # 2. Get review queue items
    rq_res = client.get("/api/review-queue")
    assert rq_res.status_code == 200
    rq_items = rq_res.json()
    assert isinstance(rq_items, list)

    # 3. Submit BLOCK decision to /api/review-queue/{tx_id}/decision
    dec_payload = {
        "decision": "BLOCKED",
        "notes": "Analyst manual block decision test",
        "reviewer_name": "Test Analyst"
    }
    dec_res = client.post(f"/api/review-queue/{tx_id}/decision", json=dec_payload)
    assert dec_res.status_code == 200
    assert dec_res.json()["status"] == "success"
    assert dec_res.json()["final_decision"] == "BLOCK"

    # 4. Verify review queue status updated to BLOCKED on re-fetch
    rq_res_updated = client.get("/api/review-queue")
    assert rq_res_updated.status_code == 200
    updated_item = next((item for item in rq_res_updated.json() if item["transaction_id"] == tx_id), None)
    assert updated_item is not None
    assert updated_item["status"] == "BLOCKED"
    assert updated_item["reviewer_decision"] == "BLOCKED"

    # 5. Verify invalid route /api/review/{tx_id}/decision returns 404
    bad_res = client.post(f"/api/review/{tx_id}/decision", json=dec_payload)
    assert bad_res.status_code == 404

