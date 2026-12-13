from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.config import settings
from app.db.database import get_db
from app.schemas.schemas import DetailedInvestigationResponse, SimulationRequest
from app.security import rate_limit
from app.services.transaction_pipeline import analyze_and_persist_transaction

router = APIRouter(prefix="/api/simulate", tags=["Simulation"])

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
        device_id="DEV-ENTERPRISE-SERVER",
        ip_address="64.233.160.1",
        location_city="New York",
        location_country="US",
        velocity_last_24h=1,
        failed_attempts_24h=0,
        customer_account_age_days=400,
        customer_baseline_avg_amount=8500.0
    )
}


@router.post(
    "",
    response_model=DetailedInvestigationResponse,
    dependencies=[Depends(rate_limit("simulate", lambda: settings.RATE_LIMIT_SIMULATE_PER_MIN))]
)
async def run_simulation(req: SimulationRequest, db: Session = Depends(get_db)):
    effective_scenario_id = req.scenario_id
    # Load preset defaults only for fields NOT explicitly supplied in the request payload
    if req.scenario_id and req.scenario_id in PREDEFINED_SCENARIOS:
        base_data = PREDEFINED_SCENARIOS[req.scenario_id].model_dump()
        explicit_overrides = {
            k: getattr(req, k)
            for k in req.model_fields_set
            if k != "scenario_id"
        }
        base_data.update(explicit_overrides)
        req = SimulationRequest(**base_data)

    return await analyze_and_persist_transaction(
        db,
        amount=req.amount,
        currency=req.currency,
        customer_id=req.customer_id,
        merchant_name=req.merchant_name,
        payment_method=req.payment_method,
        device_id=req.device_id,
        ip_address=req.ip_address,
        location_city=req.location_city,
        location_country=req.location_country,
        velocity_last_24h=req.velocity_last_24h,
        failed_attempts_24h=req.failed_attempts_24h,
        customer_account_age_days=req.customer_account_age_days,
        customer_baseline_avg_amount=req.customer_baseline_avg_amount,
        use_submitted_customer_profile=True,
        is_simulated=True,
        scenario_id=effective_scenario_id,
        actor_name="RiskPilot Simulation Engine",
    )
