from typing import List, Dict, Tuple, Any, Optional
from app.schemas.schemas import RiskSignalSchema, RuleExecutionSchema

# Default Signal Weights (Configurable; must sum to 1.0)
DEFAULT_WEIGHTS = {
    "amount_anomaly": 0.15,
    "velocity_anomaly": 0.20,
    "device_anomaly": 0.15,
    "location_anomaly": 0.10,
    "failed_attempts": 0.10,
    "customer_behavior": 0.15,
    "payment_method_anomaly": 0.05,
    "ip_risk": 0.10
}

# Composite Score Weights & Policy Escalation Parameters
# Signal Engine (behavioral/network heuristics): 75%
# ML Anomaly Classifier (synthetic-trained RandomForest): 25%
# Rule Engine: additive escalation boost (+3.0 per HIGH rule, +5.0 per CRITICAL rule, capped at +20.0)
# plus deterministic policy floor for severe rule triggers.
SIGNAL_COMPONENT_WEIGHT = 0.75
ML_COMPONENT_WEIGHT = 0.25
MAX_RULE_BOOST = 20.0


class RiskEngine:
    def __init__(self, weights: Dict[str, float] = None):
        self.weights = weights or DEFAULT_WEIGHTS

    def evaluate_signals(
        self,
        amount: float,
        baseline_avg_amount: float,
        velocity_last_24h: int,
        device_id: str,
        default_device: str,
        location_city: str,
        location_country: str,
        default_location: str,
        failed_attempts_24h: int,
        account_age_days: int,
        payment_method: str,
        ip_address: str
    ) -> Tuple[float, List[RiskSignalSchema]]:
        """
        Evaluates 8 independent risk signals, calculates individual contribution scores,
        and aggregates into a normalized 0-100 signal risk score.
        """
        signals: List[RiskSignalSchema] = []
        raw_scores: Dict[str, float] = {}

        # 1. Amount Anomaly Signal
        multiplier = amount / max(baseline_avg_amount, 1.0)
        if multiplier > 5.0:
            amount_score = 100.0
            severity = "HIGH" if multiplier <= 8.0 else "CRITICAL"
            desc = f"Transaction amount (${amount:,.2f}) is {multiplier:.1f}x higher than customer's 30-day baseline (${baseline_avg_amount:,.2f})."
        elif multiplier > 2.5:
            amount_score = 65.0
            severity = "MEDIUM"
            desc = f"Transaction amount (${amount:,.2f}) is elevated ({multiplier:.1f}x of average baseline)."
        elif multiplier > 1.5:
            amount_score = 30.0
            severity = "LOW"
            desc = f"Transaction amount (${amount:,.2f}) is slightly above historical average."
        else:
            amount_score = 0.0
            severity = "LOW"
            desc = f"Transaction amount (${amount:,.2f}) is consistent with customer's historical profile."

        raw_scores["amount_anomaly"] = amount_score
        signals.append(RiskSignalSchema(
            signal_name="Amount Anomaly",
            category="BEHAVIORAL",
            severity=severity,
            contribution_score=round(amount_score * self.weights["amount_anomaly"], 1),
            description=desc
        ))

        # 2. Velocity Anomaly Signal
        if velocity_last_24h >= 8:
            vel_score = 100.0
            severity = "CRITICAL"
            desc = f"Extreme transaction velocity detected: {velocity_last_24h} payment requests within 24 hours."
        elif velocity_last_24h >= 4:
            vel_score = 70.0
            severity = "HIGH"
            desc = f"High velocity burst: {velocity_last_24h} transactions initiated in the past 24 hours."
        elif velocity_last_24h >= 2:
            vel_score = 35.0
            severity = "MEDIUM"
            desc = f"Moderate activity: {velocity_last_24h} transactions in 24 hours."
        else:
            vel_score = 0.0
            severity = "LOW"
            desc = "Normal transaction velocity."

        raw_scores["velocity_anomaly"] = vel_score
        signals.append(RiskSignalSchema(
            signal_name="Velocity Surge",
            category="VELOCITY",
            severity=severity,
            contribution_score=round(vel_score * self.weights["velocity_anomaly"], 1),
            description=desc
        ))

        # 3. Device Anomaly Signal
        is_new_device = bool(default_device and device_id != default_device)
        if is_new_device and multiplier > 3.0:
            dev_score = 90.0
            severity = "HIGH"
            desc = f"Unrecognized device ({device_id}) combined with high-value payment."
        elif is_new_device:
            dev_score = 60.0
            severity = "MEDIUM"
            desc = f"First-time device identifier detected ({device_id}). Primary device on record: {default_device or 'None'}."
        else:
            dev_score = 0.0
            severity = "LOW"
            desc = f"Transaction originated from customer's trusted device ({device_id})."

        raw_scores["device_anomaly"] = dev_score
        signals.append(RiskSignalSchema(
            signal_name="Device Identification",
            category="DEVICE",
            severity=severity,
            contribution_score=round(dev_score * self.weights["device_anomaly"], 1),
            description=desc
        ))

        # 4. Location & Geographic Anomaly Signal
        curr_loc = f"{location_city}, {location_country}"
        is_new_loc = bool(default_location and curr_loc.lower() != default_location.lower())
        default_country = default_location.split(",")[-1].strip().upper() if default_location and "," in default_location else ""
        is_cross_border = bool(is_new_loc and default_country and location_country.strip().upper() != default_country)
        if is_cross_border:
            loc_score = 85.0
            severity = "HIGH"
            desc = f"Cross-border location mismatch: Initiated from {curr_loc}, while baseline is {default_location}."
        elif is_new_loc:
            loc_score = 50.0
            severity = "MEDIUM"
            desc = f"New geographic location ({curr_loc}) differing from primary address ({default_location})."
        else:
            loc_score = 0.0
            severity = "LOW"
            desc = f"Location ({curr_loc}) matches customer's registered geographic area."

        raw_scores["location_anomaly"] = loc_score
        signals.append(RiskSignalSchema(
            signal_name="Geographic Location",
            category="GEOGRAPHIC",
            severity=severity,
            contribution_score=round(loc_score * self.weights["location_anomaly"], 1),
            description=desc
        ))

        # 5. Failed Attempt Surge Signal
        if failed_attempts_24h >= 4:
            fail_score = 100.0
            severity = "CRITICAL"
            desc = f"Account Takeover / Testing indicator: {failed_attempts_24h} consecutive failed authorization attempts in 24 hours."
        elif failed_attempts_24h >= 2:
            fail_score = 65.0
            severity = "HIGH"
            desc = f"{failed_attempts_24h} failed payment attempts recorded prior to this transaction."
        elif failed_attempts_24h == 1:
            fail_score = 30.0
            severity = "LOW"
            desc = "1 recent failed authorization attempt recorded."
        else:
            fail_score = 0.0
            severity = "LOW"
            desc = "Clean authorization history (0 recent failed attempts)."

        raw_scores["failed_attempts"] = fail_score
        signals.append(RiskSignalSchema(
            signal_name="Authorization Failures",
            category="AUTHENTICATION",
            severity=severity,
            contribution_score=round(fail_score * self.weights["failed_attempts"], 1),
            description=desc
        ))

        # 6. Customer Behavior & Account Maturity Signal
        if account_age_days < 7 and multiplier > 2.0:
            beh_score = 90.0
            severity = "HIGH"
            desc = f"New account ({account_age_days} days old) attempting high-value transaction relative to history."
        elif account_age_days < 14:
            beh_score = 50.0
            severity = "MEDIUM"
            desc = f"Recent account registration ({account_age_days} days active)."
        else:
            beh_score = 0.0
            severity = "LOW"
            desc = f"Established customer profile ({account_age_days} days account history)."

        raw_scores["customer_behavior"] = beh_score
        signals.append(RiskSignalSchema(
            signal_name="Customer Maturity",
            category="PROFILE",
            severity=severity,
            contribution_score=round(beh_score * self.weights["customer_behavior"], 1),
            description=desc
        ))

        # 7. Payment Method Risk Signal
        high_risk_methods = ["CRYPTO", "PREPAID_CARD", "GIFT_CARD"]
        if payment_method in high_risk_methods:
            pm_score = 75.0
            severity = "MEDIUM"
            desc = f"High-risk or irreversible payment method used ({payment_method})."
        else:
            pm_score = 0.0
            severity = "LOW"
            desc = f"Standard payment method ({payment_method})."

        raw_scores["payment_method_anomaly"] = pm_score
        signals.append(RiskSignalSchema(
            signal_name="Payment Instrument",
            category="INSTRUMENT",
            severity=severity,
            contribution_score=round(pm_score * self.weights["payment_method_anomaly"], 1),
            description=desc
        ))

        # 8. IP Risk Signal (Synthetic Reputation Check)
        suspicious_subnets = ["185.220.", "193.218.", "45.154.", "194.26."]
        is_proxy_ip = any(ip_address.startswith(prefix) for prefix in suspicious_subnets)
        if is_proxy_ip:
            ip_score = 95.0
            severity = "CRITICAL"
            desc = f"IP address ({ip_address}) belongs to known anonymizing proxy/VPN node."
        else:
            ip_score = 0.0
            severity = "LOW"
            desc = f"IP address ({ip_address}) clean reputation score."

        raw_scores["ip_risk"] = ip_score
        signals.append(RiskSignalSchema(
            signal_name="IP Reputation",
            category="NETWORK",
            severity=severity,
            contribution_score=round(ip_score * self.weights["ip_risk"], 1),
            description=desc
        ))

        # Composite Signal Score Calculation
        signal_score = sum(raw_scores[key] * self.weights[key] for key in raw_scores)
        signal_score = min(max(round(signal_score, 1), 0.0), 100.0)

        return signal_score, signals

    def calculate_composite_score(
        self,
        signal_score: float,
        ml_score: float,
        rules: List[RuleExecutionSchema],
    ) -> Tuple[float, Dict[str, Any]]:
        """
        Deterministically combines Signal Engine (75%), ML Anomaly Probability (25%),
        and Rule Engine escalation bonuses/policy floors into an explainable 0-100 score.
        """
        core_triggered = [
            r for r in rules
            if r.triggered and r.rule_code != "RULE_MULTI_SIGNAL_ESCALATION"
        ]
        critical_rules = [r for r in core_triggered if r.severity == "CRITICAL"]
        high_rules = [r for r in core_triggered if r.severity == "HIGH"]

        raw_rule_boost = (len(critical_rules) * 5.0) + (len(high_rules) * 3.0)
        rule_boost = min(MAX_RULE_BOOST, round(raw_rule_boost, 1))

        weighted_signal = round(signal_score * SIGNAL_COMPONENT_WEIGHT, 2)
        weighted_ml = round(ml_score * ML_COMPONENT_WEIGHT, 2)
        base_score = weighted_signal + weighted_ml + rule_boost

        policy_floor_applied: Optional[str] = None
        if len(critical_rules) >= 2 and len(core_triggered) >= 3:
            if base_score < 80.0:
                base_score = 80.0
                policy_floor_applied = "CRITICAL_MULTI_VECTOR_BLOCK_FLOOR (score >= 80)"
        elif len(critical_rules) >= 1 or len(core_triggered) >= 2:
            if base_score < 35.0:
                base_score = 35.0
                policy_floor_applied = "RULE_ESCALATION_REVIEW_FLOOR (score >= 35)"

        final_score = min(max(round(base_score, 1), 0.0), 100.0)

        breakdown = {
            "signal_score": round(signal_score, 1),
            "signal_weight": SIGNAL_COMPONENT_WEIGHT,
            "weighted_signal_contribution": round(weighted_signal, 1),
            "ml_score": round(ml_score, 1),
            "ml_weight": ML_COMPONENT_WEIGHT,
            "weighted_ml_contribution": round(weighted_ml, 1),
            "triggered_rule_count": len(core_triggered),
            "rule_boost": rule_boost,
            "policy_floor_applied": policy_floor_applied,
            "final_score": final_score,
        }
        return final_score, breakdown


def get_risk_level_and_decision(risk_score: float) -> Tuple[str, str, float]:
    """
    Maps 0-100 score to Risk Level, Decision, and System Confidence.
    Thresholds:
      80.0 - 100.0 -> CRITICAL / BLOCK
      60.0 - 79.9  -> HIGH     / REVIEW
      35.0 - 59.9  -> MEDIUM   / REVIEW
       0.0 - 34.9  -> LOW      / APPROVE
    """
    if risk_score >= 80.0:
        level = "CRITICAL"
        decision = "BLOCK"
        confidence = 94.0
    elif risk_score >= 60.0:
        level = "HIGH"
        decision = "REVIEW"
        confidence = 88.0
    elif risk_score >= 35.0:
        level = "MEDIUM"
        decision = "REVIEW"
        confidence = 82.0
    else:
        level = "LOW"
        decision = "APPROVE"
        confidence = 96.0

    return level, decision, confidence
