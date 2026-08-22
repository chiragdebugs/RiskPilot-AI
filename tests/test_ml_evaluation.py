import sys
import os
import pytest
import numpy as np
from fastapi.testclient import TestClient

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from ml.metrics import calculate_ml_metrics, compute_threshold_curve

client = TestClient(app)

def test_programmatic_metrics_calculation():
    y_true = np.array([1, 1, 1, 0, 0, 0, 0, 0, 0, 0])
    y_pred_proba = np.array([0.9, 0.8, 0.4, 0.1, 0.2, 0.1, 0.3, 0.7, 0.2, 0.1])
    amounts = np.array([500.0, 300.0, 200.0, 50.0, 60.0, 70.0, 80.0, 100.0, 40.0, 90.0])

    # Threshold 0.50 -> y_pred = [1, 1, 0, 0, 0, 0, 0, 1, 0, 0]
    # TP=2 (idx 0,1), FP=1 (idx 7), TN=6, FN=1 (idx 2)
    metrics = calculate_ml_metrics(y_true, y_pred_proba, amounts, threshold=0.50)

    assert metrics["confusion_matrix"]["tp"] == 2
    assert metrics["confusion_matrix"]["fp"] == 1
    assert metrics["confusion_matrix"]["tn"] == 6
    assert metrics["confusion_matrix"]["fn"] == 1

    assert metrics["precision"] == round((2 / 3) * 100.0, 2)
    assert metrics["recall"] == round((2 / 3) * 100.0, 2)

    curve = compute_threshold_curve(y_true, y_pred_proba, amounts)
    assert len(curve) == 9
    assert "threshold" in curve[0]


def test_model_evaluation_api():
    response = client.get("/api/model/evaluation")
    assert response.status_code == 200
    data = response.json()
    assert "held_out_metrics" in data
    assert "confusion_matrix" in data["held_out_metrics"]
    assert "business_costs" in data["held_out_metrics"]
    assert "threshold_curve" in data
    assert len(data["threshold_curve"]) > 0
