from typing import List
from app.schemas.schemas import RuleExecutionSchema

class RuleEngine:
    def evaluate_rules(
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
        ip_address: str
    ) -> List[RuleExecutionSchema]:
        """
        Evaluates deterministic financial risk rules and returns execution results.
        """
        rules: List[RuleExecutionSchema] = []
        multiplier = amount / max(baseline_avg_amount, 1.0)
        curr_loc = f"{location_city}, {location_country}"
        is_new_device = bool(default_device and device_id != default_device)
        is_new_loc = bool(default_location and curr_loc.lower() != default_location.lower())

        # 1. Rule: Amount Spike relative to history
        r1_triggered = multiplier >= 5.0
        rules.append(RuleExecutionSchema(
            rule_code="RULE_HIGH_AMOUNT_HISTORICAL",
            rule_name="Extreme Amount Anomaly",
            category="AMOUNT",
            severity="HIGH",
            triggered=r1_triggered,
            description="IF transaction amount is > 5x historical average THEN trigger amount alert."
        ))

        # 2. Rule: Rapid Transaction Velocity
        r2_triggered = velocity_last_24h >= 5
        rules.append(RuleExecutionSchema(
            rule_code="RULE_RAPID_VELOCITY",
            rule_name="High Velocity Burst",
            category="VELOCITY",
            severity="HIGH",
            triggered=r2_triggered,
            description="IF 5+ transactions occur within a 24-hour window THEN escalate velocity risk."
        ))

        # 3. Rule: New Device + High Amount
        r3_triggered = is_new_device and multiplier >= 3.0
        rules.append(RuleExecutionSchema(
            rule_code="RULE_NEW_DEVICE_HIGH_VAL",
            rule_name="Unrecognized Device + High Value",
            category="COMPLEX",
            severity="CRITICAL",
            triggered=r3_triggered,
            description="IF new device AND amount > 3x average THEN escalate to critical review."
        ))

        # 4. Rule: New Location + Unusual Amount
        r4_triggered = is_new_loc and multiplier >= 2.5
        rules.append(RuleExecutionSchema(
            rule_code="RULE_NEW_LOCATION_UNUSUAL_AMT",
            rule_name="Geographic Anomaly + Elevated Amount",
            category="COMPLEX",
            severity="HIGH",
            triggered=r4_triggered,
            description="IF foreign/new location AND amount > 2.5x baseline THEN flag geographic mismatch."
        ))

        # 5. Rule: Multiple Failed Attempts
        r5_triggered = failed_attempts_24h >= 2
        rules.append(RuleExecutionSchema(
            rule_code="RULE_FAILED_ATTEMPTS_BEFORE_SUCCESS",
            rule_name="Authorization Failure Surge",
            category="SECURITY",
            severity="CRITICAL",
            triggered=r5_triggered,
            description="IF multiple failed authorization attempts occur prior to approval THEN flag potential attack."
        ))

        # 6. Rule: Suspicious Proxy IP
        suspicious_subnets = ["185.220.", "193.218.", "45.154.", "194.26."]
        r6_triggered = any(ip_address.startswith(prefix) for prefix in suspicious_subnets)
        rules.append(RuleExecutionSchema(
            rule_code="RULE_PROXY_IP_DETECTED",
            rule_name="Anonymizing Proxy Network",
            category="NETWORK",
            severity="CRITICAL",
            triggered=r6_triggered,
            description="IF IP matches known VPN or proxy exit node THEN escalate network threat."
        ))

        # 7. Rule: Multiple Co-occurring High Risk Signals
        triggered_count = sum(1 for r in rules if r.triggered)
        r7_triggered = triggered_count >= 2
        rules.append(RuleExecutionSchema(
            rule_code="RULE_MULTI_SIGNAL_ESCALATION",
            rule_name="Multi-Vector Threat Escalation",
            category="ESCALATION",
            severity="CRITICAL",
            triggered=r7_triggered,
            description="IF 2 or more independent risk rules trigger THEN mandate human review or block."
        ))

        return rules
