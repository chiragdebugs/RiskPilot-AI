import sys
import os
from typing import Tuple, Dict

# Import MLInferenceEngine from ml package
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))
from ml.inference import MLInferenceEngine

class MLEngine:
    def __init__(self):
        self.engine = MLInferenceEngine()

    def predict_anomaly(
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
        Executes real ML model prediction using the feature mapping layer.
        """
        return self.engine.predict_fraud_probability(
            amount=amount,
            baseline_avg_amount=baseline_avg_amount,
            velocity_last_24h=velocity_last_24h,
            failed_attempts_24h=failed_attempts_24h,
            is_new_device=is_new_device,
            is_new_location=is_new_location,
            account_age_days=account_age_days,
            is_proxy_ip=is_proxy_ip
        )
