import os
import random
import numpy as np
import pandas as pd

def generate_synthetic_transactions(num_samples: int = 5000, random_seed: int = 42) -> pd.DataFrame:
    np.random.seed(random_seed)
    random.seed(random_seed)

    records = []
    for i in range(num_samples):
        # 85% legitimate, 15% fraudulent
        is_fraud = 1 if random.random() < 0.15 else 0

        if is_fraud:
            baseline_avg_amount = round(np.random.exponential(scale=120.0) + 20, 2)
            multiplier = round(np.random.uniform(2.5, 12.0), 2)
            amount = round(baseline_avg_amount * multiplier, 2)
            velocity_last_24h = int(np.random.poisson(lam=5) + 1)
            failed_attempts_24h = int(np.random.choice([0, 1, 2, 3, 4, 5], p=[0.2, 0.2, 0.2, 0.2, 0.1, 0.1]))
            is_new_device = 1 if random.random() < 0.75 else 0
            is_new_location = 1 if random.random() < 0.65 else 0
            account_age_days = int(np.random.randint(1, 45))
            is_proxy_ip = 1 if random.random() < 0.35 else 0
        else:
            baseline_avg_amount = round(np.random.exponential(scale=150.0) + 30, 2)
            multiplier = round(np.random.normal(loc=1.0, scale=0.3), 2)
            multiplier = max(0.2, multiplier)
            amount = round(baseline_avg_amount * multiplier, 2)
            velocity_last_24h = int(np.random.poisson(lam=1) + 1)
            failed_attempts_24h = 0 if random.random() < 0.92 else 1
            is_new_device = 1 if random.random() < 0.10 else 0
            is_new_location = 1 if random.random() < 0.12 else 0
            account_age_days = int(np.random.randint(30, 730))
            is_proxy_ip = 0 if random.random() < 0.98 else 1

        records.append({
            "amount": amount,
            "baseline_avg_amount": baseline_avg_amount,
            "multiplier": multiplier,
            "velocity_last_24h": velocity_last_24h,
            "failed_attempts_24h": failed_attempts_24h,
            "is_new_device": is_new_device,
            "is_new_location": is_new_location,
            "account_age_days": account_age_days,
            "is_proxy_ip": is_proxy_ip,
            "is_fraud": is_fraud
        })

    df = pd.DataFrame(records)
    return df

if __name__ == "__main__":
    out_dir = os.path.dirname(__file__)
    os.makedirs(out_dir, exist_ok=True)
    df = generate_synthetic_transactions(5000)
    out_path = os.path.join(out_dir, "synthetic_transactions.csv")
    df.to_csv(out_path, index=False)
    print(f"Generated {len(df)} synthetic transactions to {out_path}")
