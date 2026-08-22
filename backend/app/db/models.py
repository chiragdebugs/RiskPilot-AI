import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.db.database import Base

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(50), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    email = Column(String(100), nullable=False)
    account_age_days = Column(Integer, default=30)
    baseline_avg_amount = Column(Float, default=100.0)
    default_device = Column(String(100), nullable=True)
    default_location = Column(String(100), nullable=True)
    risk_tier = Column(String(20), default="LOW")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transactions = relationship("Transaction", back_populates="customer")


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), unique=True, index=True, nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    amount = Column(Float, nullable=False)
    currency = Column(String(10), default="USD")
    customer_id = Column(String(50), ForeignKey("customers.customer_id"), nullable=False)
    merchant_name = Column(String(100), nullable=False)
    payment_method = Column(String(50), nullable=False)
    device_id = Column(String(100), nullable=False)
    ip_address = Column(String(50), nullable=False)
    location_city = Column(String(100), nullable=False)
    location_country = Column(String(100), nullable=False)
    velocity_last_24h = Column(Integer, default=1)
    failed_attempts_24h = Column(Integer, default=0)
    
    # Analysis outputs
    risk_score = Column(Float, default=0.0)  # 0 to 100
    risk_level = Column(String(20), default="LOW")  # LOW, MEDIUM, HIGH, CRITICAL
    decision = Column(String(20), default="APPROVE")  # APPROVE, REVIEW, BLOCK
    confidence = Column(Float, default=95.0)  # 0 to 100
    is_simulated = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    customer = relationship("Customer", back_populates="transactions")
    assessment = relationship("RiskAssessment", back_populates="transaction", uselist=False, cascade="all, delete-orphan")
    signals = relationship("RiskSignal", back_populates="transaction", cascade="all, delete-orphan")
    rules = relationship("RuleExecution", back_populates="transaction", cascade="all, delete-orphan")
    investigation = relationship("Investigation", back_populates="transaction", uselist=False, cascade="all, delete-orphan")
    review_item = relationship("ReviewQueueItem", back_populates="transaction", uselist=False, cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="transaction", cascade="all, delete-orphan")


class RiskAssessment(Base):
    __tablename__ = "risk_assessments"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), ForeignKey("transactions.transaction_id"), nullable=False)
    overall_score = Column(Float, nullable=False)
    risk_level = Column(String(20), nullable=False)
    decision = Column(String(20), nullable=False)
    confidence = Column(Float, nullable=False)
    ml_anomaly_score = Column(Float, default=0.0)
    ml_feature_importances = Column(JSON, nullable=True)
    calculated_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="assessment")


class RiskSignal(Base):
    __tablename__ = "risk_signals"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), ForeignKey("transactions.transaction_id"), nullable=False)
    signal_name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False)
    severity = Column(String(20), nullable=False)  # LOW, MEDIUM, HIGH, CRITICAL
    contribution_score = Column(Float, nullable=False)  # e.g., 15.5
    description = Column(Text, nullable=False)

    transaction = relationship("Transaction", back_populates="signals")


class RuleExecution(Base):
    __tablename__ = "rule_executions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), ForeignKey("transactions.transaction_id"), nullable=False)
    rule_code = Column(String(50), nullable=False)
    rule_name = Column(String(100), nullable=False)
    category = Column(String(50), nullable=False)
    severity = Column(String(20), nullable=False)
    triggered = Column(Boolean, default=False)
    description = Column(Text, nullable=False)

    transaction = relationship("Transaction", back_populates="rules")


class Investigation(Base):
    __tablename__ = "investigations"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), ForeignKey("transactions.transaction_id"), nullable=False)
    summary = Column(Text, nullable=False)
    risk_level = Column(String(20), nullable=False)
    recommended_action = Column(String(20), nullable=False)
    confidence = Column(Float, nullable=False)
    evidence_json = Column(JSON, nullable=False)
    recommended_next_step = Column(Text, nullable=False)
    limitations_json = Column(JSON, nullable=True)
    is_fallback = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="investigation")


class ReviewQueueItem(Base):
    __tablename__ = "review_queue"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), ForeignKey("transactions.transaction_id"), nullable=False)
    status = Column(String(30), default="PENDING")  # PENDING, APPROVED, BLOCKED, VERIFICATION_REQUESTED
    reviewer_decision = Column(String(20), nullable=True)
    reviewer_notes = Column(Text, nullable=True)
    assigned_to = Column(String(100), default="Risk Analyst")
    reviewed_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    transaction = relationship("Transaction", back_populates="review_item")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), ForeignKey("transactions.transaction_id"), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow, index=True)
    event_type = Column(String(50), nullable=False)  # TRANSACTION_ANALYZED, MANUAL_REVIEW_DECISION, SYSTEM_OVERRIDE
    actor = Column(String(100), default="RiskPilot System")
    risk_score = Column(Float, nullable=False)
    triggered_rules_summary = Column(Text, nullable=True)
    ml_score = Column(Float, nullable=True)
    ai_decision = Column(String(20), nullable=True)
    ai_confidence = Column(Float, nullable=True)
    final_decision = Column(String(20), nullable=False)
    notes = Column(Text, nullable=True)
    system_version = Column(String(30), default="1.0.0-sandbox")

    transaction = relationship("Transaction", back_populates="audit_logs")
