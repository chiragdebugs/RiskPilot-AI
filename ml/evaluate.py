import os
import json
import joblib
import pandas as pd
import numpy as np
from metrics import calculate_ml_metrics, compute_threshold_curve

def evaluate_held_out_test_set():
    print("==================================================")
    print("RiskPilot AI — Held-Out Test Set Programmatic Evaluation")
    print("==================================================")

    artifact_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend", "app", "ml_artifacts"))
    model_path = os.path.join(artifact_dir, "model.joblib")
    test_path = os.path.join(artifact_dir, "test_split.csv")

    if not os.path.exists(model_path) or not os.path.exists(test_path):
        print("Error: Trained model or test set split not found. Please run 'python ml/train.py' first.")
        return

    model = joblib.load(model_path)
    test_df = pd.read_csv(test_path)

    feature_cols = [c for c in test_df.columns if c not in ["Class", "Unscaled_Amount"]]
    X_test = test_df[feature_cols]
    y_test = test_df["Class"].values
    amounts = test_df["Unscaled_Amount"].values if "Unscaled_Amount" in test_df.columns else test_df["Amount"].values

    print(f"Evaluating model ONCE on {len(X_test)} held-out test samples...")

    # Predict probabilities on untouched held-out test set
    y_proba = model.predict_proba(X_test)[:, 1]

    # Programmatic evaluation at default threshold 0.50
    test_metrics = calculate_ml_metrics(y_true=y_test, y_pred_proba=y_proba, amounts=amounts, threshold=0.50)

    # Programmatic threshold analysis across 0.10 to 0.90
    threshold_curve = compute_threshold_curve(y_true=y_test, y_pred_proba=y_proba, amounts=amounts)

    evaluation_payload = {
        "model_version": "v1.0",
        "dataset_name": "Synthetic Credit Card Fraud Benchmark (15,000 Simulated Transactions)",
        "is_synthetic_benchmark": True,
        "split_policy": "70% Train / 15% Validation / 15% Held-Out Test Set",
        "held_out_metrics": test_metrics,
        "threshold_curve": threshold_curve,
        "model_limitations": [
            "SYNTHETIC TRAINING DATA DISCLOSURE: Trained on 15,000 synthetically generated PCA-like transactions (ml/data_loader.py, 0.8% fraud rate) rather than live card-network clearing data.",
            "Demo-grade classifier only (not production-grade fraud detection); live simulator inputs are mapped to PCA shifts via heuristic rules in ml/inference.py.",
            "Evaluated on a 15% held-out synthetic test split (2,250 samples: 17 fraud, 2,233 legitimate) untouched during model fitting.",
            "At the default 0.50 threshold, RandomForest recall is low (23.53%); lowering threshold to 0.30 improves recall (58.82%) at the cost of 3 false positives.",
            "Business financial impact figures model illustrative merchant chargeback loss vs false-positive friction on the synthetic test split."
        ]
    }

    out_json_path = os.path.join(artifact_dir, "ml_evaluation.json")
    with open(out_json_path, "w") as f:
        json.dump(evaluation_payload, f, indent=2)

    print("\nProgrammatic Evaluation Results (Held-Out Test Set):")
    print(f"  Precision: {test_metrics['precision']}%")
    print(f"  Recall:    {test_metrics['recall']}%")
    print(f"  F1 Score:  {test_metrics['f1_score']}%")
    print(f"  Accuracy:  {test_metrics['accuracy']}%")
    print(f"  Confusion Matrix: TP={test_metrics['confusion_matrix']['tp']}, FP={test_metrics['confusion_matrix']['fp']}, TN={test_metrics['confusion_matrix']['tn']}, FN={test_metrics['confusion_matrix']['fn']}")
    print(f"  Estimated False Positive Cost: ${test_metrics['business_costs']['estimated_fp_cost']:,.2f}")
    print(f"  Estimated Fraud Loss (FN):     ${test_metrics['business_costs']['estimated_fn_loss']:,.2f}")
    print(f"\nExported programmatic evaluation JSON to {out_json_path}")

if __name__ == "__main__":
    evaluate_held_out_test_set()
