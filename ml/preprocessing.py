import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from typing import Tuple, Dict, Any

def preprocess_and_split_data(
    df: pd.DataFrame,
    test_size: float = 0.15,
    val_size: float = 0.15,
    random_state: int = 42
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, StandardScaler, Dict[str, Any]]:
    """
    Splits the dataset into Training (70%), Validation (15%), and Held-Out Test Set (15%)
    using stratified sampling to preserve class distribution across splits.
    Preserves Unscaled_Amount for accurate dollar-based financial impact calculations.
    """
    feature_cols = [c for c in df.columns if c not in ["Class"]]

    X = df[feature_cols].copy()
    X["Unscaled_Amount"] = df["Amount"]
    y = df["Class"]

    # First split off Held-Out Test Set (15%)
    X_train_val, X_test, y_train_val, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    # Calculate validation proportion relative to remaining train_val data
    val_relative_size = val_size / (1.0 - test_size)
    X_train, X_val, y_train, y_val = train_test_split(
        X_train_val, y_train_val, test_size=val_relative_size, random_state=random_state, stratify=y_train_val
    )

    # Scale Amount and Time features for model input
    scaler = StandardScaler()
    scale_cols = ["Amount", "Time"]
    
    # Fit scaler on X_train ONLY to prevent data leakage
    X_train_scaled = X_train.copy()
    X_val_scaled = X_val.copy()
    X_test_scaled = X_test.copy()

    X_train_scaled[scale_cols] = scaler.fit_transform(X_train[scale_cols])
    X_val_scaled[scale_cols] = scaler.transform(X_val[scale_cols])
    X_test_scaled[scale_cols] = scaler.transform(X_test[scale_cols])

    train_df = pd.concat([X_train_scaled, y_train], axis=1)
    val_df = pd.concat([X_val_scaled, y_val], axis=1)
    test_df = pd.concat([X_test_scaled, y_test], axis=1)

    split_info = {
        "total_samples": len(df),
        "train_samples": len(train_df),
        "val_samples": len(val_df),
        "test_samples": len(test_df),
        "train_fraud": int(y_train.sum()),
        "val_fraud": int(y_val.sum()),
        "test_fraud": int(y_test.sum()),
        "train_fraud_rate_pct": round(float(y_train.mean() * 100.0), 3),
        "test_fraud_rate_pct": round(float(y_test.mean() * 100.0), 3),
        "features": feature_cols
    }

    return train_df, val_df, test_df, scaler, split_info
