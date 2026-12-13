import os
import sys
import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.config import settings
from app.db.database import Base, normalize_database_url
from app.db.models import Transaction
from app.db.seed import seed_demo_data_if_empty
from app.main import app
from app.schemas.schemas import RiskSignalSchema, RuleExecutionSchema
from app.security import rate_limiter
from app.services.ai_investigator import AIInvestigator
from app.services.chat_service import ChatService

client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_rate_limiter_fixture():
    rate_limiter.reset()
    yield
    rate_limiter.reset()


def test_database_url_normalization():
    assert normalize_database_url("postgres://u:p@host:5432/db") == "postgresql://u:p@host:5432/db"
    assert normalize_database_url("postgresql://u:p@host:5432/db") == "postgresql://u:p@host:5432/db"
    assert normalize_database_url("sqlite:///./riskpilot.db") == "sqlite:///./riskpilot.db"


@pytest.mark.asyncio
async def test_gemini_uses_header_not_query_param_and_redacts_errors(monkeypatch, capsys):
    secret_key = "SUPER_SECRET_TEST_GEMINI_KEY_12345"
    captured = {}

    class MockClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, headers=None, json=None):
            captured["url"] = url
            captured["headers"] = headers or {}
            req = httpx.Request("POST", f"{url}?key={secret_key}")
            resp = httpx.Response(403, request=req)
            raise httpx.HTTPStatusError("Forbidden", request=req, response=resp)

    monkeypatch.setattr(httpx, "AsyncClient", MockClient)

    inv = AIInvestigator()
    inv.api_key = secret_key
    result = await inv.investigate_transaction(
        transaction_data={
            "transaction_id": "TXN-SEC-1",
            "amount": 500.0,
            "currency": "USD",
            "merchant_name": "Test Merchant",
            "payment_method": "CREDIT_CARD",
            "device_id": "DEV-1",
            "location_city": "Austin",
            "location_country": "US",
            "ip_address": "1.2.3.4",
            "velocity_last_24h": 1,
            "failed_attempts_24h": 0,
        },
        customer_data={"customer_id": "C-1", "account_age_days": 50, "baseline_avg_amount": 100.0},
        overall_risk_score=45.0,
        risk_level="MEDIUM",
        decision="REVIEW",
        confidence=82.0,
        signals=[
            RiskSignalSchema(
                signal_name="Amount Anomaly",
                category="BEHAVIORAL",
                severity="MEDIUM",
                contribution_score=9.8,
                description="5x baseline",
            )
        ],
        rules=[
            RuleExecutionSchema(
                rule_code="R1",
                rule_name="Rule 1",
                category="AMOUNT",
                severity="HIGH",
                triggered=True,
                description="Desc",
            )
        ],
        ml_score=40.0,
        ml_feature_importances={},
    )

    assert result.is_fallback is True
    assert "key=" not in captured["url"]
    assert captured["headers"].get("x-goog-api-key") == secret_key

    out = capsys.readouterr().out
    assert secret_key not in out


@pytest.mark.asyncio
async def test_chat_service_uses_header_and_redacts_errors(monkeypatch, capsys):
    secret_key = "SUPER_SECRET_CHAT_KEY_67890"
    captured = {}

    class MockClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, headers=None, json=None):
            captured["url"] = url
            captured["headers"] = headers or {}
            req = httpx.Request("POST", url)
            resp = httpx.Response(500, request=req)
            raise httpx.HTTPStatusError("Server Error", request=req, response=resp)

    monkeypatch.setattr(httpx, "AsyncClient", MockClient)

    chat = ChatService()
    chat.api_key = secret_key
    res = await chat.answer_investigation_question(
        "Why was this flagged?",
        {"transaction_id": "TXN-1", "amount": 200.0, "baseline_avg_amount": 50.0, "risk_score": 50.0, "decision": "REVIEW"},
    )

    assert "key=" not in captured["url"]
    assert captured["headers"].get("x-goog-api-key") == secret_key
    assert "TXN-1" in res.answer

    out = capsys.readouterr().out
    assert secret_key not in out


def test_cors_allowlist_and_security_headers():
    allowed_res = client.options(
        "/api/simulate",
        headers={
            "Origin": "https://riskpilot-ai-frontend.onrender.com",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert allowed_res.status_code == 200
    assert allowed_res.headers.get("access-control-allow-origin") == "https://riskpilot-ai-frontend.onrender.com"
    assert allowed_res.headers.get("access-control-allow-credentials") is None

    disallowed_res = client.options(
        "/api/simulate",
        headers={
            "Origin": "https://malicious-site.example",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert disallowed_res.headers.get("access-control-allow-origin") is None

    # Cross-origin GET must expose X-Total-Count without exposing credentials or relaxing origin
    audit_cors = client.get(
        "/api/audit-logs?limit=5",
        headers={"Origin": "https://riskpilot-ai-frontend.onrender.com"},
    )
    assert audit_cors.status_code == 200
    assert audit_cors.headers.get("access-control-allow-origin") == "https://riskpilot-ai-frontend.onrender.com"
    exposed = audit_cors.headers.get("access-control-expose-headers", "")
    assert "X-Total-Count" in [h.strip() for h in exposed.split(",")]
    assert audit_cors.headers.get("access-control-allow-credentials") is None

    health_res = client.get("/api/health")
    assert health_res.status_code == 200
    assert health_res.headers.get("x-content-type-options") == "nosniff"
    assert health_res.headers.get("x-frame-options") == "DENY"
    assert health_res.json()["database"] == "connected"


def test_input_validation_rejects_invalid_payloads():
    bad_sim = client.post("/api/simulate", json={"amount": -10})
    assert bad_sim.status_code == 422

    bad_dec = client.post(
        "/api/review-queue/TXN-NONEXISTENT/decision",
        json={"decision": "INVALID_DECISION"},
    )
    assert bad_dec.status_code == 422


def test_rate_limiting_and_optional_write_key(monkeypatch):
    monkeypatch.setattr(settings, "RATE_LIMIT_ENABLED", True)
    monkeypatch.setattr(settings, "RATE_LIMIT_DECISION_PER_MIN", 2)

    # First two requests pass validation and reach 404 (not rate limited)
    r1 = client.post("/api/review-queue/NONEXISTENT/decision", json={"decision": "APPROVED"})
    r2 = client.post("/api/review-queue/NONEXISTENT/decision", json={"decision": "APPROVED"})
    r3 = client.post("/api/review-queue/NONEXISTENT/decision", json={"decision": "APPROVED"})
    assert r1.status_code == 404
    assert r2.status_code == 404
    assert r3.status_code == 429
    assert "Retry-After" in r3.headers

    rate_limiter.reset()
    monkeypatch.setattr(settings, "DEMO_WRITE_API_KEY", "demo-secret-token")
    r_unauth = client.post("/api/review-queue/NONEXISTENT/decision", json={"decision": "APPROVED"})
    assert r_unauth.status_code == 401
    r_auth = client.post(
        "/api/review-queue/NONEXISTENT/decision",
        json={"decision": "APPROVED"},
        headers={"X-API-Key": "demo-secret-token"},
    )
    assert r_auth.status_code == 404


def test_idempotent_demo_seeding(tmp_path):
    db_file = tmp_path / "seed_test.db"
    test_engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    db = TestingSessionLocal()
    try:
        first = seed_demo_data_if_empty(db, num_transactions=5)
        assert first["seeded"] is True
        assert first["transactions"] == 5

        txs = db.query(Transaction).all()
        assert len(txs) == 5
        assert all(tx.is_simulated is True for tx in txs)
        assert all(tx.transaction_id.startswith("DEMO-TXN-") for tx in txs)

        # Second call on non-empty DB must be a safe no-op
        second = seed_demo_data_if_empty(db, num_transactions=5)
        assert second["seeded"] is False
        assert second["reason"] == "database_not_empty"
        assert db.query(Transaction).count() == 5
    finally:
        db.close()
        test_engine.dispose()


def test_graceful_database_failure_handling(monkeypatch):
    from sqlalchemy.exc import OperationalError
    import app.main as main_mod

    monkeypatch.setattr(main_mod, "check_database_health", lambda: False)
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "degraded"
    assert body["database"] == "unavailable"

    from app.db.database import get_db

    def broken_db():
        raise OperationalError("SELECT 1", {}, Exception("secret_dsn_password_should_not_leak"))

    app.dependency_overrides[get_db] = broken_db
    try:
        dash_res = client.get("/api/dashboard")
        assert dash_res.status_code == 503
        assert dash_res.json()["error_type"] == "DatabaseUnavailable"
        assert "secret_dsn_password_should_not_leak" not in dash_res.text
    finally:
        app.dependency_overrides.pop(get_db, None)

