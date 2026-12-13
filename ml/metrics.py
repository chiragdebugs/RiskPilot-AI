import numpy as np
import pandas as pd
from typing import Dict, Any, List
from sklearn.metrics import precision_score, recall_score, f1_score, accuracy_score, confusion_matrix

def calculate_ml_metrics(
    y_true: np.ndarray,
    y_pred_proba: np.ndarray,
    amounts: np.ndarray,
    threshold: float = 0.50
) -> Dict[str, Any]:
    """
    Calculates programmatic ML evaluation metrics, confusion matrix,
    and business cost estimations for a given decision threshold.
    """
    y_pred = (y_pred_proba >= threshold).astype(int)

    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()

    precision = float(precision_score(y_true, y_pred, zero_division=0))
    recall = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))
    accuracy = float(accuracy_score(y_true, y_pred))

    fpr = float(fp / (fp + tn)) if (fp + tn) > 0 else 0.0
    fnr = float(fn / (fn + tp)) if (fn + tp) > 0 else 0.0

    # Business Cost Modeling
    legit_mask = (y_true == 0)
    fraud_mask = (y_true == 1)

    avg_legit_amt = float(np.mean(amounts[legit_mask])) if np.sum(legit_mask) > 0 else 85.0
    avg_fraud_amt = float(np.mean(amounts[fraud_mask])) if np.sum(fraud_mask) > 0 else 350.0

    # False Positive Cost: Customer friction / lost transaction revenue
    estimated_fp_cost = round(float(fp * avg_legit_amt), 2)

    # False Negative Loss: Fraudulent chargeback loss suffered by merchant
    # Calculate exact sum of amounts for FN transactions if amounts provided
    fn_indices = np.where((y_true == 1) & (y_pred == 0))[0]
    estimated_fn_loss = round(float(np.sum(amounts[fn_indices])), 2) if len(fn_indices) > 0 else round(float(fn * avg_fraud_amt), 2)

    # True Positive Saved Capital: Fraud caught and prevented
    tp_indices = np.where((y_true == 1) & (y_pred == 1))[0]
    prevented_fraud_capital = round(float(np.sum(amounts[tp_indices])), 2) if len(tp_indices) > 0 else round(float(tp * avg_fraud_amt), 2)

    net_saved_capital = round(prevented_fraud_capital - estimated_fp_cost, 2)

    return {
        "threshold": round(threshold, 2),
        "precision": round(precision * 100.0, 2),
        "recall": round(recall * 100.0, 2),
        "f1_score": round(f1 * 100.0, 2),
        "accuracy": round(accuracy * 100.0, 2),
        "false_positive_rate": round(fpr * 100.0, 2),
        "false_negative_rate": round(fnr * 100.0, 2),
        "confusion_matrix": {
            "tp": int(tp),
            "fp": int(fp),
            "tn": int(tn),
            "fn": int(fn)
        },
        "sample_counts": {
            "total": int(len(y_true)),
            "fraud_count": int(np.sum(y_true == 1)),
            "legitimate_count": int(np.sum(y_true == 0))
        },
        "business_costs": {
            "avg_legitimate_amount": round(avg_legit_amt, 2),
            "avg_fraud_amount": round(avg_fraud_amt, 2),
            "estimated_fp_cost": estimated_fp_cost,
            "estimated_fn_loss": estimated_fn_loss,
            "prevented_fraud_capital": prevented_fraud_capital,
            "net_saved_capital": net_saved_capital
        }
    }


def compute_threshold_curve(
    y_true: np.ndarray,
    y_pred_proba: np.ndarray,
    amounts: np.ndarray,
    thresholds: List[float] = None
) -> List[Dict[str, Any]]:
    """
    Computes programmatic precision, recall, FP count, FN count, and estimated cost
    across decision thresholds from 0.10 to 0.90.
    """
    if thresholds is None:
        thresholds = [0.10, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90]

    curve = []
    for t in thresholds:
        m = calculate_ml_metrics(y_true, y_pred_proba, amounts, threshold=t)
        curve.append({
            "threshold": round(t, 2),
            "precision": m["precision"],
            "recall": m["recall"],
            "f1_score": m["f1_score"],
            "accuracy": m["accuracy"],
            "false_positive_rate": m["false_positive_rate"],
            "false_negative_rate": m["false_negative_rate"],
            "true_positives": m["confusion_matrix"]["tp"],
            "false_positives": m["confusion_matrix"]["fp"],
            "true_negatives": m["confusion_matrix"]["tn"],
            "false_negatives": m["confusion_matrix"]["fn"],
            "estimated_fp_cost": m["business_costs"]["estimated_fp_cost"],
            "estimated_fn_loss": m["business_costs"]["estimated_fn_loss"],
            "prevented_fraud_capital": m["business_costs"]["prevented_fraud_capital"],
            "net_saved_capital": m["business_costs"]["net_saved_capital"],
        })
    return curve
