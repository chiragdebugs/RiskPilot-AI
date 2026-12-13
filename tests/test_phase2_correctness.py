import os
import sys
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.database import Base, get_db
from app.main import app
from app.schemas.schemas import RuleExecutionSchema
from app.security import rate_limiter
from app.services.risk_engine import RiskEngine, get_risk_level_and_decision
from ml.inference import MLInferenceEngine


def make_isolated_client(tmp_path):
    db_file = tmp_path / "phase2_test.db"
    test_engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    return TestClient(app), test_engine


def test_composite_scoring_normal_suspicious_and_high_risk():
    engine = RiskEngine()
    no_rules = [
        RuleExecutionSchema(
            rule_code="RULE_TEST",
            rule_name="Test Rule",
            category="AMOUNT",
            severity="HIGH",
            triggered=False,
            description="Not triggered",
        )
    ]

    # Normal: low signal + low ML + no rules -> APPROVE
    low_score, low_bd = engine.calculate_composite_score(signal_score=4.0, ml_score=0.0, rules=no_rules)
    lvl, dec, _ = get_risk_level_and_decision(low_score)
    assert low_score < 35.0
    assert lvl == "LOW"
    assert dec == "APPROVE"
    assert low_bd["final_score"] == low_score

    # ML + Signal blend elevates borderline signal into REVIEW
    susp_score, susp_bd = engine.calculate_composite_score(signal_score=28.0, ml_score=80.0, rules=no_rules)
    lvl2, dec2, _ = get_risk_level_and_decision(susp_score)
    assert susp_score == 41.0  # 28*0.75 (21) + 80*0.25 (20)
    assert lvl2 == "MEDIUM"
    assert dec2 == "REVIEW"
    assert susp_bd["weighted_ml_contribution"] == 20.0

    # Critical rule policy floor prevents silent APPROVE even if signal score is low
    crit_rules = [
        RuleExecutionSchema(
            rule_code="RULE_PROXY_IP_DETECTED",
            rule_name="Proxy IP",
            category="NETWORK",
            severity="CRITICAL",
            triggered=True,
            description="Proxy IP",
        )
    ]
    floor_score, floor_bd = engine.calculate_composite_score(signal_score=10.0, ml_score=0.0, rules=crit_rules)
    lvl3, dec3, _ = get_risk_level_and_decision(floor_score)
    assert floor_score >= 35.0
    assert dec3 == "REVIEW"
    assert floor_bd["policy_floor_applied"] is not None

    # High-risk multi-vector attack -> CRITICAL / BLOCK
    multi_crit = [
        RuleExecutionSchema(rule_code="R1", rule_name="R1", category="C", severity="CRITICAL", triggered=True, description="d"),
        RuleExecutionSchema(rule_code="R2", rule_name="R2", category="C", severity="CRITICAL", triggered=True, description="d"),
        RuleExecutionSchema(rule_code="R3", rule_name="R3", category="C", severity="HIGH", triggered=True, description="d"),
    ]
    high_score, _ = engine.calculate_composite_score(signal_score=82.0, ml_score=95.0, rules=multi_crit)
    lvl4, dec4, _ = get_risk_level_and_decision(high_score)
    assert high_score >= 80.0
    assert lvl4 == "CRITICAL"
    assert dec4 == "BLOCK"


def test_ml_local_shift_sensitivities_differ_per_transaction():
    ml = MLInferenceEngine()
    _, normal_feats = ml.predict_fraud_probability(65.0, 70.0, 1, 0, False, False, 180, False)
    _, attack_feats = ml.predict_fraud_probability(5000.0, 100.0, 9, 4, True, True, 5, True)
    assert normal_feats != attack_feats
    assert "Baseline Legitimate Profile (No Elevated Shifts)" in normal_feats


def test_model_evaluation_synthetic_disclosure_and_threshold_fields(tmp_path):
    client, test_engine = make_isolated_client(tmp_path)
    try:
        res = client.get("/api/model/evaluation")
        assert res.status_code == 200
        data = res.json()
        assert data["is_synthetic_benchmark"] is True
        assert "Synthetic" in data["dataset_name"]
        first_pt = data["threshold_curve"][0]
        assert "true_positives" in first_pt
        assert "true_negatives" in first_pt
        assert "accuracy" in first_pt
        assert "net_saved_capital" in first_pt
    finally:
        app.dependency_overrides.pop(get_db, None)
        test_engine.dispose()


def test_simulator_preserves_manual_edits_after_preset(tmp_path):
    rate_limiter.reset()
    client, test_engine = make_isolated_client(tmp_path)
    try:
        # 1. Preset-only request still loads preset defaults
        preset_only = client.post("/api/simulate", json={"scenario_id": "SCENARIO_RAPID_VELOCITY"})
        assert preset_only.status_code == 200
        assert preset_only.json()["transaction"]["amount"] == 890.0
        assert preset_only.json()["transaction"]["velocity_last_24h"] == 9

        # 2. Preset + manual overrides MUST preserve manual edits
        edited_payload = {
            "scenario_id": "SCENARIO_SUSPICIOUS_HIGH_VAL",
            "amount": 55.0,
            "customer_id": "CUST-EDIT-TEST",
            "merchant_name": "Local Bakery",
            "payment_method": "APPLE_PAY",
            "device_id": "DEV-PRIMARY-01",
            "ip_address": "64.233.160.1",
            "location_city": "New York",
            "location_country": "US",
            "velocity_last_24h": 1,
            "failed_attempts_24h": 0,
            "customer_account_age_days": 200,
            "customer_baseline_avg_amount": 55.0,
        }
        edited_res = client.post("/api/simulate", json=edited_payload)
        assert edited_res.status_code == 200
        body = edited_res.json()
        assert body["transaction"]["amount"] == 55.0
        assert body["transaction"]["merchant_name"] == "Local Bakery"
        assert body["decision"] == "APPROVE"
        assert body["score_breakdown"] is not None

        # 3. Trusted presets (Normal & VIP) evaluate cleanly as APPROVE
        norm_res = client.post("/api/simulate", json={"scenario_id": "SCENARIO_NORMAL"})
        assert norm_res.status_code == 200
        assert norm_res.json()["decision"] == "APPROVE"

        vip_res = client.post("/api/simulate", json={"scenario_id": "SCENARIO_LEGITIMATE_HIGH_VAL"})
        assert vip_res.status_code == 200
        assert vip_res.json()["decision"] == "APPROVE"
    finally:
        app.dependency_overrides.pop(get_db, None)
        test_engine.dispose()


def test_dashboard_kpis_donut_colors_and_empty_state(tmp_path):
    rate_limiter.reset()
    client, test_engine = make_isolated_client(tmp_path)
    try:
        # Empty DB state
        empty_res = client.get("/api/dashboard")
        assert empty_res.status_code == 200
        empty_data = empty_res.json()
        assert empty_data["total_transactions"] == 0
        assert empty_data["settled_volume"] == 0.0
        assert empty_data["risk_trend"] == []

        # Seed 1 APPROVE ($100) and 1 BLOCK ($5000) via API
        r_ok = client.post("/api/simulate", json={"scenario_id": "SCENARIO_NORMAL", "amount": 100.0, "customer_baseline_avg_amount": 100.0})
        assert r_ok.status_code == 200
        r_blk = client.post("/api/simulate", json={
            "amount": 5000.0,
            "customer_id": "CUST-BLK",
            "merchant_name": "High Risk",
            "payment_method": "PREPAID_CARD",
            "device_id": "DEV-BAD",
            "ip_address": "185.220.101.5",
            "location_city": "Bucharest",
            "location_country": "RO",
            "velocity_last_24h": 9,
            "failed_attempts_24h": 4,
            "customer_account_age_days": 3,
            "customer_baseline_avg_amount": 100.0,
        })
        assert r_blk.status_code == 200
        assert r_blk.json()["decision"] == "BLOCK"

        dash_res = client.get("/api/dashboard")
        assert dash_res.status_code == 200
        dash = dash_res.json()
        assert dash["total_transactions"] == 2
        assert dash["approved_count"] == 1
        assert dash["blocked_count"] == 1
        assert dash["settled_volume"] == 100.0
        assert dash["blocked_volume"] == 5000.0
        assert dash["total_volume"] == 5100.0

        # Distinct colors & levels in risk_distribution
        colors = [item["color"] for item in dash["risk_distribution"]]
        levels = [item["level"] for item in dash["risk_distribution"]]
        assert levels == ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
        assert len(set(colors)) == 4

        # Days with 0 transactions must report 0.0 (not fabricated 15.0)
        zero_days = [d for d in dash["risk_trend"] if d["transactions"] == 0]
        assert all(d["avg_score"] == 0.0 for d in zero_days)
    finally:
        app.dependency_overrides.pop(get_db, None)
        test_engine.dispose()


def test_transaction_ingestion_filtering_queue_and_audit_headers(tmp_path):
    rate_limiter.reset()
    client, test_engine = make_isolated_client(tmp_path)
    try:
        # POST /api/transactions (non-simulated ingestion)
        ingest_res = client.post("/api/transactions", json={
            "amount": 4500.0,
            "currency": "USD",
            "customer_id": "CUST-LIVE-1",
            "merchant_name": "Live Merchant",
            "payment_method": "CREDIT_CARD",
            "device_id": "DEV-NEW-1",
            "ip_address": "185.220.101.9",
            "location_city": "Bucharest",
            "location_country": "RO",
            "velocity_last_24h": 7,
            "failed_attempts_24h": 3,
        })
        assert ingest_res.status_code == 200
        ingested = ingest_res.json()
        tx_id = ingested["transaction"]["transaction_id"]
        assert tx_id.startswith("TXN-")
        assert ingested["transaction"]["is_simulated"] is False
        assert ingested["decision"] in ["REVIEW", "BLOCK"]

        # Multi-decision filter & sort
        tx_list = client.get("/api/transactions?decision=REVIEW,BLOCK&sort_by=amount&sort_order=desc")
        assert tx_list.status_code == 200
        assert tx_list.json()["total"] == 1

        # Review queue status filter
        rq_pending = client.get("/api/review-queue?status=PENDING")
        assert rq_pending.status_code == 200
        assert len(rq_pending.json()) == 1

        # Audit logs X-Total-Count header
        audit_res = client.get("/api/audit-logs?limit=10&offset=0")
        assert audit_res.status_code == 200
        assert isinstance(audit_res.json(), list)
        assert int(audit_res.headers["X-Total-Count"]) >= 1
    finally:
        app.dependency_overrides.pop(get_db, None)
        test_engine.dispose()


def test_stored_score_breakdown_policy_floor_and_legacy_records(tmp_path):
    from app.db.models import AuditLog, Customer, RiskAssessment, RiskSignal, RuleExecution, Transaction

    rate_limiter.reset()
    db_file = tmp_path / "phase3_parta.db"
    test_engine = create_engine(f"sqlite:///{db_file}", connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)

    try:
        # 1. Normal score (no policy floor) persisted and retrieved
        norm_sim = client.post("/api/simulate", json={"scenario_id": "SCENARIO_NORMAL"})
        assert norm_sim.status_code == 200
        norm_tx_id = norm_sim.json()["transaction"]["transaction_id"]
        norm_inv = client.get(f"/api/investigations/{norm_tx_id}")
        assert norm_inv.status_code == 200
        norm_bd = norm_inv.json()["score_breakdown"]
        assert norm_bd["policy_floor_applied"] is None
        assert norm_bd["is_legacy_scoring"] is False
        assert norm_bd["final_score"] == norm_inv.json()["risk_score"]

        # 2. 80.0 CRITICAL_MULTI_VECTOR_BLOCK_FLOOR persisted and retrieved
        floor_sim = client.post("/api/simulate", json={"scenario_id": "SCENARIO_SUSPICIOUS_HIGH_VAL"})
        assert floor_sim.status_code == 200
        floor_sim_data = floor_sim.json()
        assert floor_sim_data["score_breakdown"]["policy_floor_applied"] == "CRITICAL_MULTI_VECTOR_BLOCK_FLOOR (score >= 80)"
        assert floor_sim_data["risk_score"] == 80.0

        floor_tx_id = floor_sim_data["transaction"]["transaction_id"]
        floor_inv = client.get(f"/api/investigations/{floor_tx_id}")
        assert floor_inv.status_code == 200
        floor_bd = floor_inv.json()["score_breakdown"]
        assert floor_bd["policy_floor_applied"] == "CRITICAL_MULTI_VECTOR_BLOCK_FLOOR (score >= 80)"
        assert floor_bd["final_score"] == 80.0
        assert floor_bd["is_legacy_scoring"] is False

        # 3. 35.0 RULE_ESCALATION_REVIEW_FLOOR persisted and retrieved (proxy IP only on otherwise clean tx)
        review_floor_sim = client.post("/api/simulate", json={
            "amount": 50.0,
            "customer_id": "CUST-FLOOR-35",
            "merchant_name": "Proxy Test",
            "payment_method": "CREDIT_CARD",
            "device_id": "DEV-PRIMARY-01",
            "ip_address": "185.220.101.4",
            "location_city": "New York",
            "location_country": "US",
            "velocity_last_24h": 1,
            "failed_attempts_24h": 0,
            "customer_account_age_days": 100,
            "customer_baseline_avg_amount": 50.0,
        })
        assert review_floor_sim.status_code == 200
        rf_data = review_floor_sim.json()
        assert rf_data["risk_score"] == 35.0
        assert rf_data["score_breakdown"]["policy_floor_applied"] == "RULE_ESCALATION_REVIEW_FLOOR (score >= 35)"

        rf_inv = client.get(f"/api/investigations/{rf_data['transaction']['transaction_id']}")
        assert rf_inv.status_code == 200
        rf_bd = rf_inv.json()["score_breakdown"]
        assert rf_bd["policy_floor_applied"] == "RULE_ESCALATION_REVIEW_FLOOR (score >= 35)"
        assert rf_bd["final_score"] == 35.0

        # 4. Legacy pre-Phase-2 record (signal-only risk_score=62.2, signal sum=62.3, ml=63.0, triggered rules)
        db = TestingSessionLocal()
        try:
            db.add(Customer(
                customer_id="LEGACY-CUST-1",
                name="Legacy User",
                email="legacy@example.invalid",
                account_age_days=120,
                baseline_avg_amount=100.0,
                default_device="DEV-OLD",
                default_location="New York, US",
            ))
            db.flush()
            db.add(Transaction(
                transaction_id="TXN-LEGACY-622",
                amount=600.0,
                currency="USD",
                customer_id="LEGACY-CUST-1",
                merchant_name="Legacy Merchant",
                payment_method="CREDIT_CARD",
                device_id="DEV-NEW",
                ip_address="185.220.101.10",
                location_city="Bucharest",
                location_country="RO",
                velocity_last_24h=4,
                failed_attempts_24h=1,
                risk_score=62.2,
                risk_level="HIGH",
                decision="REVIEW",
                confidence=88.0,
                is_simulated=False,
            ))
            db.flush()
            db.add(RiskSignal(
                transaction_id="TXN-LEGACY-622",
                signal_name="Legacy Composite Signals",
                category="BEHAVIORAL",
                severity="HIGH",
                contribution_score=62.3,
                description="Legacy signal sum",
            ))
            db.add(RuleExecution(
                transaction_id="TXN-LEGACY-622",
                rule_code="RULE_PROXY_IP_DETECTED",
                rule_name="Anonymizing Proxy Network",
                category="NETWORK",
                severity="CRITICAL",
                triggered=True,
                description="Proxy IP",
            ))
            db.add(RiskAssessment(
                transaction_id="TXN-LEGACY-622",
                overall_score=62.2,
                risk_level="HIGH",
                decision="REVIEW",
                confidence=88.0,
                ml_anomaly_score=63.0,
                ml_feature_importances={"V14": 50.0},
            ))
            db.add(AuditLog(
                transaction_id="TXN-LEGACY-622",
                event_type="TRANSACTION_ANALYZED",
                actor="RiskPilot System Engine",
                risk_score=62.2,
                triggered_rules_summary="Anonymizing Proxy Network",
                ml_score=63.0,
                ai_decision="REVIEW",
                ai_confidence=88.0,
                final_decision="REVIEW",
                notes="Initial automated risk evaluation completed.",
                system_version="1.0.0-sandbox",
            ))
            db.commit()
        finally:
            db.close()

        legacy_inv = client.get("/api/investigations/TXN-LEGACY-622")
        assert legacy_inv.status_code == 200
        legacy_json = legacy_inv.json()
        assert legacy_json["risk_score"] == 62.2
        legacy_bd = legacy_json["score_breakdown"]
        assert legacy_bd["is_legacy_scoring"] is True
        assert legacy_bd["policy_floor_applied"] is None
        assert legacy_bd["final_score"] == 62.2
        assert legacy_bd["weighted_signal_contribution"] == 62.2
        assert legacy_bd["ml_weight"] == 0.0
        assert legacy_bd["rule_boost"] == 0.0

        # 5. Adversarial coincidence test: legacy record whose signal-only score (35.0)
        # happens to equal the Phase 2 composite floor (35.0) must STILL be classified as legacy
        db = TestingSessionLocal()
        try:
            db.add(Transaction(
                transaction_id="TXN-LEGACY-COINCIDENCE-35",
                amount=300.0,
                currency="USD",
                customer_id="LEGACY-CUST-1",
                merchant_name="Coincidence Merchant",
                payment_method="CREDIT_CARD",
                device_id="DEV-OLD",
                ip_address="185.220.101.10",
                location_city="New York",
                location_country="US",
                velocity_last_24h=1,
                failed_attempts_24h=0,
                risk_score=35.0,
                risk_level="MEDIUM",
                decision="REVIEW",
                confidence=82.0,
                is_simulated=False,
            ))
            db.flush()
            db.add(RiskSignal(
                transaction_id="TXN-LEGACY-COINCIDENCE-35",
                signal_name="Legacy Signals",
                category="BEHAVIORAL",
                severity="MEDIUM",
                contribution_score=35.0,
                description="Signal sum 35.0",
            ))
            db.add(RuleExecution(
                transaction_id="TXN-LEGACY-COINCIDENCE-35",
                rule_code="RULE_PROXY_IP_DETECTED",
                rule_name="Anonymizing Proxy Network",
                category="NETWORK",
                severity="CRITICAL",
                triggered=True,
                description="Proxy IP",
            ))
            db.add(RiskAssessment(
                transaction_id="TXN-LEGACY-COINCIDENCE-35",
                overall_score=35.0,
                risk_level="MEDIUM",
                decision="REVIEW",
                confidence=82.0,
                ml_anomaly_score=10.0,
                ml_feature_importances={"V14": 50.0},
            ))
            db.add(AuditLog(
                transaction_id="TXN-LEGACY-COINCIDENCE-35",
                event_type="TRANSACTION_ANALYZED",
                actor="RiskPilot Simulation Engine",
                risk_score=35.0,
                triggered_rules_summary="Anonymizing Proxy Network",
                ml_score=10.0,
                ai_decision="REVIEW",
                ai_confidence=82.0,
                final_decision="REVIEW",
                notes="Real-time evaluation complete. Fallback mode: True",
                system_version="1.0.0-sandbox",
            ))
            db.commit()
        finally:
            db.close()

        coinc_inv = client.get("/api/investigations/TXN-LEGACY-COINCIDENCE-35")
        assert coinc_inv.status_code == 200
        coinc_bd = coinc_inv.json()["score_breakdown"]
        assert coinc_bd["is_legacy_scoring"] is True
        assert coinc_bd["policy_floor_applied"] is None
        assert coinc_bd["final_score"] == 35.0
        assert coinc_bd["ml_weight"] == 0.0
    finally:
        app.dependency_overrides.pop(get_db, None)
        test_engine.dispose()
