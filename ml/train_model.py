import os
import joblib
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, roc_auc_score
from generate_data import generate_synthetic_transactions

def train_and_export_model():
    print("Generating synthetic training data...")
    df = generate_synthetic_transactions(5000, random_seed=42)

    features = [
        "amount",
        "baseline_avg_amount",
        "multiplier",
        "velocity_last_24h",
        "failed_attempts_24h",
        "is_new_device",
        "is_new_location",
        "account_age_days",
        "is_proxy_ip"
    ]

    X = df[features]
    y = df["is_fraud"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    print("Training RandomForest Anomaly Classifier...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=8,
        random_state=42,
        class_weight="balanced"
    )
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    y_proba = model.predict_proba(X_test)[:, 1]

    auc = roc_auc_score(y_test, y_proba)
    print(f"Model Training Complete. Test ROC-AUC: {auc:.4f}")
    print(classification_report(y_test, y_pred))

    artifact_dir = os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts")
    os.makedirs(artifact_dir, exist_ok=True)
    
    artifact_path = os.path.join(artifact_dir, "model.joblib")
    meta_path = os.path.join(artifact_dir, "metadata.joblib")

    joblib.dump(model, artifact_path)
    joblib.dump({
        "features": features,
        "auc": float(auc),
        "importances": dict(zip(features, [float(x) for x in model.feature_importances_]))
    }, meta_path)

    print(f"Exported model to {artifact_path}")

if __name__ == "__main__":
    train_and_export_model()
