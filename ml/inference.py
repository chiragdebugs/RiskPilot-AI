import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple

MODEL_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts", "model.joblib"))
SCALER_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts", "scaler.joblib"))

# Legitimate baseline centers from ml/data_loader.py (used for local input-shift sensitivity)
LEGIT_PCA_MEANS = {
    "V3": 0.2,
    "V10": 0.1,
    "V12": 0.1,
    "V14": 0.1,
    "V17": 0.1,
}

PCA_FEATURE_LABELS = {
    "V1": "V1 (Amount / Proxy Shift)",
    "V2": "V2 (Velocity / Device Shift)",
    "V3": "V3 (Amount / Auth Failure Shift)",
    "V4": "V4 (Auth Failure Burst Shift)",
    "V5": "V5 (Proxy Network Shift)",
    "V10": "V10 (New Device × High Amount)",
    "V12": "V12 (Auth Failure / Proxy)",
    "V14": "V14 (Extreme Velocity / Spend)",
    "V17": "V17 (Proxy + Auth Failure)",
    "Amount": "Amount (Scaled)",
    "Time": "Time (Baseline Window)",
}


class MLInferenceEngine:
    def __init__(self):
        self.model = None
        self.scaler = None
        self.feature_names = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]
        self._load_artifacts()

    def _load_artifacts(self):
        if os.path.exists(MODEL_PATH):
            try:
                self.model = joblib.load(MODEL_PATH)
                if os.path.exists(SCALER_PATH):
                    self.scaler = joblib.load(SCALER_PATH)
            except Exception as e:
                print(f"[MLInference] Warning: Could not load model artifacts ({type(e).__name__}).")

    def map_simulator_inputs_to_model_features(
        self,
        amount: float,
        baseline_avg_amount: float,
        velocity_last_24h: int,
        failed_attempts_24h: int,
        is_new_device: bool,
        is_new_location: bool,
        account_age_days: int,
        is_proxy_ip: bool
    ) -> pd.DataFrame:
        """
        Feature Mapping Layer: Converts domain-specific payment parameters into
        derived PCA features matching the synthetic Credit Card benchmark format.
        """
        multiplier = amount / max(baseline_avg_amount, 1.0)

        v1 = -4.5 if multiplier > 5.0 or is_proxy_ip else (-2.0 if is_new_device and is_new_location else 0.0)
        v2 = 3.5 if velocity_last_24h >= 4 else (1.5 if is_new_device else 0.0)
        v3 = -6.0 if multiplier > 4.0 or failed_attempts_24h >= 2 else 0.2
        v4 = 4.0 if failed_attempts_24h >= 3 else 0.0
        v5 = -3.0 if is_proxy_ip else 0.0
        v10 = -5.0 if (multiplier > 3.0 and is_new_device) else 0.1
        v12 = -5.5 if (failed_attempts_24h >= 2 or is_proxy_ip) else 0.1
        v14 = -6.5 if (multiplier > 6.0 or velocity_last_24h >= 6) else 0.1
        v17 = -6.0 if (is_proxy_ip and failed_attempts_24h >= 1) else 0.1

        row = {
            "Time": 3600.0,
            "Amount": amount,
            "V1": v1, "V2": v2, "V3": v3, "V4": v4, "V5": v5,
            "V10": v10, "V12": v12, "V14": v14, "V17": v17
        }

        for i in range(1, 29):
            col = f"V{i}"
            if col not in row:
                row[col] = 0.0

        df = pd.DataFrame([row])
        feature_order = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]
        df = df[feature_order]

        if self.scaler is not None:
            df_scaled = df.copy()
            df_scaled[["Amount", "Time"]] = self.scaler.transform(df[["Amount", "Time"]])
            return df_scaled

        return df

    def _compute_local_feature_sensitivities(self, X_mapped: pd.DataFrame) -> Dict[str, float]:
        """
        Computes transaction-specific input-shift sensitivities (model global weight * local
        deviation from legitimate baseline) instead of returning static global importances.
        """
        if self.model is None or not hasattr(self.model, "feature_importances_"):
            return {}

        row = X_mapped.iloc[0]
        raw_weights = dict(zip(X_mapped.columns, [float(x) for x in self.model.feature_importances_]))
        local_scores: Dict[str, float] = {}

        for col, weight in raw_weights.items():
            if col == "Time":
                continue
            baseline = LEGIT_PCA_MEANS.get(col, 0.0)
            deviation = abs(float(row[col]) - baseline)
            if col == "Amount":
                # Only treat positive standardized amount (above training mean) as an elevated shift
                deviation = min(max(0.0, float(row[col])), 5.0)
            score = weight * deviation
            if score > 0.001:
                label = PCA_FEATURE_LABELS.get(col, col)
                local_scores[label] = score

        if not local_scores:
            return {"Baseline Legitimate Profile (No Elevated Shifts)": 100.0}

        top = dict(sorted(local_scores.items(), key=lambda x: x[1], reverse=True)[:5])
        total = sum(top.values()) or 1.0
        return {k: round((v / total) * 100.0, 1) for k, v in top.items()}

    def predict_fraud_probability(
        self,
        amount: float,
        baseline_avg_amount: float,
        velocity_last_24h: int,
        failed_attempts_24h: int,
        is_new_device: bool,
        is_new_location: bool,
        account_age_days: int,
        is_proxy_ip: bool
    ) -> Tuple[float, Dict[str, float]]:
        """
        Executes model inference and returns fraud probability (0-100) with
        transaction-specific input-weighted feature sensitivities.
        """
        X_mapped = self.map_simulator_inputs_to_model_features(
            amount, baseline_avg_amount, velocity_last_24h,
            failed_attempts_24h, is_new_device, is_new_location,
            account_age_days, is_proxy_ip
        )

        if self.model is not None:
            try:
                proba = float(self.model.predict_proba(X_mapped)[0][1])
                score = round(proba * 100.0, 1)
                local_sensitivities = self._compute_local_feature_sensitivities(X_mapped)
                return score, local_sensitivities
            except Exception as e:
                print(f"[MLInference] Inference error ({type(e).__name__}). Using deterministic fallback.")

        multiplier = amount / max(baseline_avg_amount, 1.0)
        raw = 10.0
        if multiplier > 3.0: raw += 35.0
        if velocity_last_24h > 3: raw += 25.0
        if failed_attempts_24h > 1: raw += 20.0
        if is_proxy_ip: raw += 10.0
        return min(round(raw, 1), 100.0), {"Fallback Heuristic Score": 100.0}
