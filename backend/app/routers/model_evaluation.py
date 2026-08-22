import os
import json
from fastapi import APIRouter, HTTPException

router = APIRouter(prefix="/api/model", tags=["Model Evaluation"])

EVAL_JSON_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "ml_artifacts", "ml_evaluation.json"))

@router.get("/evaluation")
def get_model_evaluation():
    """
    Returns programmatically computed ML evaluation metrics on the held-out test set.
    """
    if not os.path.exists(EVAL_JSON_PATH):
        raise HTTPException(status_code=404, detail="Model evaluation metrics JSON not found. Run 'python ml/evaluate.py' first.")

    try:
        with open(EVAL_JSON_PATH, "r") as f:
            data = json.load(f)
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read evaluation metrics: {e}")
