import json
import httpx
from typing import Dict, Any, List
from app.config import settings
from app.schemas.schemas import InvestigationSchema, RiskSignalSchema, RuleExecutionSchema

class AIInvestigator:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
        self.model = settings.LLM_MODEL

    async def investigate_transaction(
        self,
        transaction_data: Dict[str, Any],
        customer_data: Dict[str, Any],
        overall_risk_score: float,
        risk_level: str,
        decision: str,
        confidence: float,
        signals: List[RiskSignalSchema],
        rules: List[RuleExecutionSchema],
        ml_score: float,
        ml_feature_importances: Dict[str, float]
    ) -> InvestigationSchema:
        """
        Executes AI investigation via LLM API if key exists, otherwise gracefully degrades
        to the Deterministic Fallback Investigator.
        """
        if not self.api_key or not self.api_key.strip():
            print("[AIInvestigator] No GEMINI_API_KEY configured. Utilizing Deterministic Fallback Investigator.")
            return self._generate_deterministic_fallback(
                transaction_data, customer_data, overall_risk_score,
                risk_level, decision, confidence, signals, rules, ml_score
            )

        try:
            prompt = self._build_prompt(
                transaction_data, customer_data, overall_risk_score,
                risk_level, decision, confidence, signals, rules, ml_score, ml_feature_importances
            )

            # Call Gemini REST API
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent?key={self.api_key}"
            payload = {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {
                    "temperature": 0.2,
                    "responseMimeType": "application/json"
                }
            }

            async with httpx.AsyncClient(timeout=12.0) as client:
                response = await client.post(url, json=payload)
                response.raise_for_status()
                res_data = response.json()
                raw_text = res_data["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(raw_text)

                # Validate with Pydantic
                inv = InvestigationSchema(
                    summary=parsed.get("summary", "Analysis completed."),
                    risk_level=parsed.get("risk_level", risk_level),
                    recommended_action=parsed.get("recommended_action", decision),
                    confidence=float(parsed.get("confidence", confidence)),
                    evidence=parsed.get("evidence", []),
                    recommended_next_step=parsed.get("recommended_next_step", "Verify customer identity."),
                    limitations=parsed.get("limitations", ["AI assessment generated from available telemetry."]),
                    is_fallback=False
                )
                return inv

        except Exception as e:
            print(f"[AIInvestigator] LLM API call failed ({e}). Falling back to deterministic engine.")
            return self._generate_deterministic_fallback(
                transaction_data, customer_data, overall_risk_score,
                risk_level, decision, confidence, signals, rules, ml_score
            )

    def _build_prompt(
        self,
        transaction_data: Dict[str, Any],
        customer_data: Dict[str, Any],
        overall_risk_score: float,
        risk_level: str,
        decision: str,
        confidence: float,
        signals: List[RiskSignalSchema],
        rules: List[RuleExecutionSchema],
        ml_score: float,
        ml_feature_importances: Dict[str, float]
    ) -> str:
        triggered_rules = [r.rule_name for r in rules if r.triggered]
        high_signals = [f"{s.signal_name}: {s.description}" for s in signals if s.severity in ["HIGH", "CRITICAL"]]

        return f"""You are RiskPilot Investigator, an autonomous AI financial risk analyst.
Analyze the following payment transaction telemetry and respond ONLY in valid JSON matching this schema:

{{
  "summary": "Concise 2-sentence explanation of what occurred and why it was flagged.",
  "risk_level": "LOW|MEDIUM|HIGH|CRITICAL",
  "recommended_action": "APPROVE|REVIEW|BLOCK",
  "confidence": number_0_to_100,
  "evidence": ["point 1", "point 2", "point 3"],
  "recommended_next_step": "Actionable instructions for the risk analyst",
  "limitations": ["Data or context limitations"]
}}

--- TRANSACTION TELEMETRY ---
Transaction ID: {transaction_data.get('transaction_id')}
Amount: ${transaction_data.get('amount'):,.2f} {transaction_data.get('currency')}
Merchant: {transaction_data.get('merchant_name')}
Payment Method: {transaction_data.get('payment_method')}
Device ID: {transaction_data.get('device_id')}
Location: {transaction_data.get('location_city')}, {transaction_data.get('location_country')}
IP Address: {transaction_data.get('ip_address')}
Velocity (24h): {transaction_data.get('velocity_last_24h')} transactions
Failed Attempts (24h): {transaction_data.get('failed_attempts_24h')}

--- CUSTOMER BASELINE ---
Customer ID: {customer_data.get('customer_id')}
Account Age: {customer_data.get('account_age_days')} days
Historical Avg Spend: ${customer_data.get('baseline_avg_amount'):,.2f}
Default Device: {customer_data.get('default_device')}
Default Location: {customer_data.get('default_location')}

--- SYSTEM ENGINE OUTPUTS ---
Overall Risk Score: {overall_risk_score}/100
Evaluated Risk Level: {risk_level}
Calculated System Decision: {decision}
ML Anomaly Model Score: {ml_score}/100
Triggered Deterministic Rules: {json.dumps(triggered_rules)}
Key High Risk Signals: {json.dumps(high_signals)}

Do NOT invent non-existent transaction facts. Be precise, professional, and objective.
"""

    def _generate_deterministic_fallback(
        self,
        transaction_data: Dict[str, Any],
        customer_data: Dict[str, Any],
        overall_risk_score: float,
        risk_level: str,
        decision: str,
        confidence: float,
        signals: List[RiskSignalSchema],
        rules: List[RuleExecutionSchema],
        ml_score: float
    ) -> InvestigationSchema:
        """
        Deterministic Fallback Investigator: Synthesizes high-quality explainable evidence
        without needing an active LLM API key.
        """
        amount = transaction_data.get("amount", 0.0)
        baseline = customer_data.get("baseline_avg_amount", 100.0)
        multiplier = amount / max(baseline, 1.0)
        
        triggered = [r for r in rules if r.triggered]
        high_signals = [s for s in signals if s.severity in ["HIGH", "CRITICAL"]]

        evidence_items = []
        if multiplier > 2.0:
            evidence_items.append(f"Transaction amount of ${amount:,.2f} is {multiplier:.1f}x higher than customer's baseline average of ${baseline:,.2f}.")
        if transaction_data.get("velocity_last_24h", 1) >= 3:
            evidence_items.append(f"Elevated velocity of {transaction_data.get('velocity_last_24h')} payment attempts recorded in 24h window.")
        if transaction_data.get("failed_attempts_24h", 0) > 0:
            evidence_items.append(f"{transaction_data.get('failed_attempts_24h')} failed authorization attempt(s) prior to transaction.")
        if any(s.signal_name == "Device Identification" and s.severity != "LOW" for s in signals):
            evidence_items.append(f"First-time device identifier ({transaction_data.get('device_id')}) used.")
        if any(s.signal_name == "Geographic Location" and s.severity != "LOW" for s in signals):
            evidence_items.append(f"Geographic location mismatch ({transaction_data.get('location_city')}, {transaction_data.get('location_country')}).")

        if not evidence_items:
            evidence_items.append("Transaction characteristics match established customer behavior and low-risk parameters.")

        if decision == "BLOCK":
            summary = f"Transaction flagged as CRITICAL risk (Score: {overall_risk_score}/100) due to multiple co-occurring high-threat anomalies including {len(triggered)} triggered risk rules."
            next_step = "Block transaction immediately and suspend card pending identity verification."
        elif decision == "REVIEW":
            summary = f"Transaction marked for MANUAL REVIEW (Score: {overall_risk_score}/100). Significant deviation detected from customer's historical baseline profile."
            next_step = "Request multi-factor authentication (MFA) or verify transaction details directly with customer."
        else:
            summary = f"Transaction approved under standard operational parameters (Risk Score: {overall_risk_score}/100)."
            next_step = "Proceed with standard settlement."

        return InvestigationSchema(
            summary=summary,
            risk_level=risk_level,
            recommended_action=decision,
            confidence=confidence,
            evidence=evidence_items,
            recommended_next_step=next_step,
            limitations=[
                "AI investigation unavailable. Decision generated using deterministic risk engine.",
                "Telemetry verified against historical database snapshot."
            ],
            is_fallback=True
        )
