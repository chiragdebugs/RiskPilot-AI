import datetime
from typing import List, Optional, Any, Dict, Literal
from pydantic import BaseModel, Field, ConfigDict

# Signal & Rule Schemas
class RiskSignalSchema(BaseModel):
    signal_name: str
    category: str
    severity: str  # LOW, MEDIUM, HIGH, CRITICAL
    contribution_score: float
    description: str

class RuleExecutionSchema(BaseModel):
    rule_code: str
    rule_name: str
    category: str
    severity: str
    triggered: bool
    description: str

# AI Investigation Structured Output Schema
class InvestigationSchema(BaseModel):
    summary: str = Field(description="Concise explanation of the transaction activity.")
    risk_level: str = Field(description="LOW, MEDIUM, HIGH, or CRITICAL")
    recommended_action: str = Field(description="APPROVE, REVIEW, or BLOCK")
    confidence: float = Field(ge=0, le=100, description="Confidence percentage 0-100")
    evidence: List[str] = Field(default_factory=list, description="List of key evidence statements")
    recommended_next_step: str = Field(description="Actionable next step for compliance or security team")
    limitations: List[str] = Field(default_factory=list, description="Any data limitations or warnings")
    is_fallback: bool = Field(default=False, description="Whether generated via fallback engine")

# Transaction Schemas
class TransactionCreate(BaseModel):
    amount: float = Field(..., gt=0, le=10_000_000)
    currency: str = Field(default="USD", min_length=3, max_length=10)
    customer_id: str = Field(..., min_length=1, max_length=50)
    merchant_name: str = Field(..., min_length=1, max_length=100)
    payment_method: str = Field(..., min_length=1, max_length=50)
    device_id: str = Field(..., min_length=1, max_length=100)
    ip_address: str = Field(..., min_length=3, max_length=50)
    location_city: str = Field(..., min_length=1, max_length=100)
    location_country: str = Field(..., min_length=2, max_length=100)
    velocity_last_24h: int = Field(default=1, ge=0, le=10_000)
    failed_attempts_24h: int = Field(default=0, ge=0, le=1_000)

class TransactionResponse(BaseModel):
    id: int
    transaction_id: str
    timestamp: datetime.datetime
    amount: float
    currency: str
    customer_id: str
    merchant_name: str
    payment_method: str
    device_id: str
    ip_address: str
    location_city: str
    location_country: str
    velocity_last_24h: int
    failed_attempts_24h: int
    risk_score: float
    risk_level: str
    decision: str
    confidence: float
    is_simulated: bool

    model_config = ConfigDict(from_attributes=True)

# Detailed Investigation Page Response Schema
class DetailedInvestigationResponse(BaseModel):
    transaction: TransactionResponse
    risk_score: float
    risk_level: str
    decision: str
    confidence: float
    ml_anomaly_score: float
    ml_feature_importances: Dict[str, float]
    score_breakdown: Optional[Dict[str, Any]] = None
    signals: List[RiskSignalSchema]
    rules: List[RuleExecutionSchema]
    investigation: InvestigationSchema

# Review Queue Schemas
class ReviewDecisionRequest(BaseModel):
    decision: Literal["APPROVED", "BLOCKED", "VERIFICATION_REQUESTED"]
    notes: Optional[str] = Field(default=None, max_length=1000)
    reviewer_name: str = Field(default="Risk Ops Specialist", min_length=1, max_length=100)

class ReviewQueueItemResponse(BaseModel):
    id: int
    transaction_id: str
    status: str
    reviewer_decision: Optional[str]
    reviewer_notes: Optional[str]
    assigned_to: str
    created_at: datetime.datetime
    reviewed_at: Optional[datetime.datetime]
    transaction: TransactionResponse

    model_config = ConfigDict(from_attributes=True)

# Audit Log Response Schema
class AuditLogResponse(BaseModel):
    id: int
    transaction_id: str
    timestamp: datetime.datetime
    event_type: str
    actor: str
    risk_score: float
    triggered_rules_summary: Optional[str]
    ml_score: Optional[float]
    ai_decision: Optional[str]
    ai_confidence: Optional[float]
    final_decision: str
    notes: Optional[str]
    system_version: str

    model_config = ConfigDict(from_attributes=True)

# Simulation Request Schema
class SimulationRequest(BaseModel):
    scenario_id: Optional[str] = Field(default=None, max_length=64)  # e.g., "SCENARIO_NORMAL", "SCENARIO_HIGH_VAL", etc.
    amount: float = Field(default=1250.00, gt=0, le=10_000_000)
    currency: str = Field(default="USD", min_length=3, max_length=10)
    customer_id: str = Field(default="CUST-9021", min_length=1, max_length=50)
    merchant_name: str = Field(default="Global Luxe Tech", min_length=1, max_length=100)
    payment_method: str = Field(default="CREDIT_CARD", min_length=1, max_length=50)
    device_id: str = Field(default="DEV-NEW-8832", min_length=1, max_length=100)
    ip_address: str = Field(default="185.220.101.4", min_length=3, max_length=50)
    location_city: str = Field(default="Bucharest", min_length=1, max_length=100)
    location_country: str = Field(default="RO", min_length=2, max_length=100)
    velocity_last_24h: int = Field(default=6, ge=0, le=10_000)
    failed_attempts_24h: int = Field(default=3, ge=0, le=1_000)
    customer_account_age_days: int = Field(default=15, ge=0, le=36_500)
    customer_baseline_avg_amount: float = Field(default=145.0, gt=0, le=10_000_000)

# Dashboard Aggregated Stats
class DashboardStatsResponse(BaseModel):
    total_transactions: int
    approved_count: int
    review_count: int
    blocked_count: int
    fraud_rate: float  # Percentage (e.g., 4.2%)
    total_volume: float
    settled_volume: Optional[float] = None
    blocked_volume: Optional[float] = None
    amount_at_risk: float
    avg_risk_score: float
    risk_trend: List[Dict[str, Any]]
    volume_trend: List[Dict[str, Any]]
    risk_distribution: List[Dict[str, Any]]
    recent_suspicious: List[TransactionResponse]
    ai_alerts: List[Dict[str, Any]]

# AI Chat Assistant Schemas
class ChatMessageRequest(BaseModel):
    transaction_id: str = Field(..., min_length=1, max_length=50)
    question: str = Field(..., min_length=1, max_length=1000)

class ChatMessageResponse(BaseModel):
    answer: str
    source_context_used: List[str]
