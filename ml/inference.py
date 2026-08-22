import os
import joblib
import numpy as np
import pandas as pd
from typing import Dict, Any, Tuple

MODEL_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts", "model.joblib"))
SCALER_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts", "scaler.joblib"))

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
                print(f"[MLInference] Warning: Could not load model artifacts ({e}).")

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
        Feature Mapping Layer: Converts domain-specific payment simulator parameters into
        derived PCA features matching the Credit Card Fraud benchmark specification.
        """
        multiplier = amount / max(baseline_avg_amount, 1.0)

        # Derived PCA Feature Shift Heuristics
        # High amount multiplier & proxy IP shift V1, V3, V10 negative (strong fraud indicators)
        v1 = -4.5 if multiplier > 5.0 or is_proxy_ip else (-2.0 if is_new_device and is_new_location else 0.1)
        v2 = 3.5 if velocity_last_24h >= 4 else (1.5 if is_new_device else -0.1)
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

        # Fill remaining PCA components
        for i in range(1, 29):
            col = f"V{i}"
            if col not in row:
                row[col] = 0.0

        df = pd.DataFrame([row])
        
        # Order columns identically to training features
        feature_order = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount"]
        df = df[feature_order]

        # Apply scaling if scaler available
        if self.scaler is not None:
            df_scaled = df.copy()
            df_scaled[["Amount", "Time"]] = self.scaler.transform(df[["Amount", "Time"]])
            return df_scaled

        return df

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
        Executes model inference and returns fraud probability (0-100) with key feature importances.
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

                importances = dict(zip(X_mapped.columns, [float(x) for x in self.model.feature_importances_]))
                top_features = dict(sorted(importances.items(), key=lambda x: x[1], reverse=True)[:5])
                
                # Scale for display
                total = sum(top_features.values()) or 1.0
                norm_top = {k: round((v / total) * 100.0, 1) for k, v in top_features.items()}

                return score, norm_top
            except Exception as e:
                print(f"[MLInference] Inference error ({e}). Using deterministic fallback.")

        # Fallback if model not available
        multiplier = amount / max(baseline_avg_amount, 1.0)
        raw = 10.0
        if multiplier > 3.0: raw += 35.0
        if velocity_last_24h > 3: raw += 25.0
        if failed_attempts_24h > 1: raw += 20.0
        if is_proxy_ip: raw += 10.0
        return min(round(raw, 1), 100.0), {"V14": 35.0, "V12": 25.0, "V10": 20.0, "Amount": 10.0, "V17": 10.0}
