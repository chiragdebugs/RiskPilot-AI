import datetime
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field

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
    amount: float
    currency: str = "USD"
    customer_id: str
    merchant_name: str
    payment_method: str
    device_id: str
    ip_address: str
    location_city: str
    location_country: str
    velocity_last_24h: int = 1
    failed_attempts_24h: int = 0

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

    class Config:
        from_attributes = True

# Detailed Investigation Page Response Schema
class DetailedInvestigationResponse(BaseModel):
    transaction: TransactionResponse
    risk_score: float
    risk_level: str
    decision: str
    confidence: float
    ml_anomaly_score: float
    ml_feature_importances: Dict[str, float]
    signals: List[RiskSignalSchema]
    rules: List[RuleExecutionSchema]
    investigation: InvestigationSchema

# Review Queue Schemas
class ReviewDecisionRequest(BaseModel):
    decision: str  # APPROVED, BLOCKED, VERIFICATION_REQUESTED
    notes: Optional[str] = None
    reviewer_name: str = "Risk Ops Specialist"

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

    class Config:
        from_attributes = True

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

    class Config:
        from_attributes = True

# Simulation Request Schema
class SimulationRequest(BaseModel):
    scenario_id: Optional[str] = None  # e.g., "SCENARIO_NORMAL", "SCENARIO_HIGH_VAL", etc.
    amount: float = 1250.00
    currency: str = "USD"
    customer_id: str = "CUST-9021"
    merchant_name: str = "Global Luxe Tech"
    payment_method: str = "CREDIT_CARD"
    device_id: str = "DEV-NEW-8832"
    ip_address: str = "185.220.101.4"
    location_city: str = "Bucharest"
    location_country: str = "RO"
    velocity_last_24h: int = 6
    failed_attempts_24h: int = 3
    customer_account_age_days: int = 15
    customer_baseline_avg_amount: float = 145.0

# Dashboard Aggregated Stats
class DashboardStatsResponse(BaseModel):
    total_transactions: int
    approved_count: int
    review_count: int
    blocked_count: int
    fraud_rate: float  # Percentage (e.g., 4.2%)
    total_volume: float
    amount_at_risk: float
    avg_risk_score: float
    risk_trend: List[Dict[str, Any]]
    volume_trend: List[Dict[str, Any]]
    risk_distribution: List[Dict[str, Any]]
    recent_suspicious: List[TransactionResponse]
    ai_alerts: List[Dict[str, Any]]

# AI Chat Assistant Schemas
class ChatMessageRequest(BaseModel):
    transaction_id: str
    question: str

class ChatMessageResponse(BaseModel):
    answer: str
    source_context_used: List[str]
