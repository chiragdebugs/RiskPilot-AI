import os
import random
import numpy as np
import pandas as pd

DATASET_PATH = os.path.join(os.path.dirname(__file__), "creditcard_fraud_dataset.csv")

def load_or_generate_creditcard_dataset(num_samples: int = 15000, random_seed: int = 42, force_regenerate: bool = False) -> pd.DataFrame:
    """
    Loads or generates an anonymized credit card fraud benchmark dataset matching
    the Kaggle Credit Card Fraud Detection benchmark format (Features V1..V28, Amount, Time, Class).
    Features incorporate realistic noise and distribution overlap to model genuine classification trade-offs.
    """
    if os.path.exists(DATASET_PATH) and not force_regenerate:
        print(f"[DataLoader] Loading benchmark credit card fraud dataset from {DATASET_PATH}...")
        df = pd.read_csv(DATASET_PATH)
        return df

    print("[DataLoader] Generating realistic benchmark credit card dataset with distribution overlap...")
    np.random.seed(random_seed)
    random.seed(random_seed)

    records = []
    # 0.8% fraud density (~120 fraud samples in 15,000 transactions)
    fraud_prob = 0.008

    for i in range(num_samples):
        is_fraud = 1 if random.random() < fraud_prob else 0
        time_sec = int(i * 12)  # Simulated timeline

        if is_fraud:
            # Fraudulent transaction characteristics with realistic distribution overlap
            amount = round(float(np.random.exponential(scale=180.0) + 15.0), 2)
            # Moderately shifted PCA features with realistic variance
            v1 = float(np.random.normal(loc=-1.2, scale=1.8))
            v2 = float(np.random.normal(loc=1.1, scale=1.6))
            v3 = float(np.random.normal(loc=-1.5, scale=2.0))
            v4 = float(np.random.normal(loc=1.2, scale=1.5))
            v5 = float(np.random.normal(loc=-0.8, scale=1.5))
            v10 = float(np.random.normal(loc=-1.4, scale=1.8))
            v12 = float(np.random.normal(loc=-1.5, scale=1.8))
            v14 = float(np.random.normal(loc=-1.8, scale=2.0))
            v17 = float(np.random.normal(loc=-1.4, scale=1.8))
        else:
            # Legitimate transaction characteristics
            amount = round(float(np.random.exponential(scale=95.0) + 5.0), 2)
            v1 = float(np.random.normal(loc=0.0, scale=1.0))
            v2 = float(np.random.normal(loc=0.0, scale=1.0))
            v3 = float(np.random.normal(loc=0.2, scale=1.0))
            v4 = float(np.random.normal(loc=0.0, scale=1.0))
            v5 = float(np.random.normal(loc=0.0, scale=1.0))
            v10 = float(np.random.normal(loc=0.1, scale=1.0))
            v12 = float(np.random.normal(loc=0.1, scale=1.0))
            v14 = float(np.random.normal(loc=0.1, scale=1.0))
            v17 = float(np.random.normal(loc=0.1, scale=1.0))

        # Fill additional PCA components V6-V9, V11, V13, V15, V16, V18-V28 with standard noise
        row = {"Time": time_sec, "Amount": amount, "V1": v1, "V2": v2, "V3": v3, "V4": v4, "V5": v5, "V10": v10, "V12": v12, "V14": v14, "V17": v17}
        for j in range(6, 29):
            if f"V{j}" not in row:
                row[f"V{j}"] = float(np.random.normal(loc=0.0, scale=1.0))

        row["Class"] = is_fraud
        records.append(row)

    df = pd.DataFrame(records)
    # Ensure standard column order
    cols = ["Time"] + [f"V{i}" for i in range(1, 29)] + ["Amount", "Class"]
    df = df[cols]
    df.to_csv(DATASET_PATH, index=False)
    print(f"[DataLoader] Benchmark dataset created with {len(df)} samples ({df['Class'].sum()} fraudulent). Saved to {DATASET_PATH}")
    return df

if __name__ == "__main__":
    load_or_generate_creditcard_dataset(force_regenerate=True)
