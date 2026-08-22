import os
import joblib
import pandas as pd
from data_loader import load_or_generate_creditcard_dataset
from preprocessing import preprocess_and_split_data
from sklearn.ensemble import RandomForestClassifier

def train_fraud_detection_model():
    print("==================================================")
    print("RiskPilot AI — ML Training Pipeline")
    print("==================================================")

    # 1. Load / Regenerate Dataset with realistic overlap
    df = load_or_generate_creditcard_dataset(force_regenerate=True)

    # 2. Preprocess & Split (70% Train, 15% Val, 15% Held-Out Test)
    train_df, val_df, test_df, scaler, split_info = preprocess_and_split_data(df)

    feature_cols = split_info["features"]
    X_train = train_df[feature_cols]
    y_train = train_df["Class"]

    print(f"Training RandomForest Model on {len(X_train)} samples ({y_train.sum()} fraud cases)...")
    model = RandomForestClassifier(
        n_estimators=100,
        max_depth=10,
        random_state=42,
        class_weight="balanced"
    )
    model.fit(X_train, y_train)

    # Export artifacts
    artifact_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts"))
    os.makedirs(artifact_dir, exist_ok=True)

    model_path = os.path.join(artifact_dir, "model.joblib")
    scaler_path = os.path.join(artifact_dir, "scaler.joblib")

    joblib.dump(model, model_path)
    joblib.dump(scaler, scaler_path)

    # Save split datasets to disk for evaluate.py
    train_df.to_csv(os.path.join(artifact_dir, "train_split.csv"), index=False)
    val_df.to_csv(os.path.join(artifact_dir, "val_split.csv"), index=False)
    test_df.to_csv(os.path.join(artifact_dir, "test_split.csv"), index=False)

    print(f"Training Complete. Artifacts saved to {artifact_dir}")

if __name__ == "__main__":
    train_fraud_detection_model()
