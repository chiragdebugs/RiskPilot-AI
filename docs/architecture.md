# RiskPilot AI — Track 02 Architecture & Technical Specification

> **Razorpay AI Buildathon — Track 02: AI Risk Manager**

RiskPilot AI is an enterprise payment risk intelligence platform built for real-time fraud investigation, explainable AI scoring, deterministic rule enforcement, and human-in-the-loop review routing.

---

## 1. High-Level Architecture Diagram

```mermaid
flowchart TD
    subgraph Pipeline [Track 02 ML Pipeline & Model Evaluation]
        DataLoader[ml/data_loader.py] --> Preprocess[ml/preprocessing.py]
        Preprocess -->|70% Train Split| Train[ml/train.py - RandomForest]
        Preprocess -->|15% Held-Out Test Split| Evaluate[ml/evaluate.py]
        
        Train --> ModelArtifact[model.joblib & scaler.joblib]
        Evaluate --> MetricsArtifact[ml_evaluation.json]
    end

    subgraph Backend [FastAPI Backend Engine]
        ModelArtifact --> Inference[ml/inference.py Feature Mapper]
        MetricsArtifact --> EvalAPI[GET /api/model/evaluation]
        
        Inference --> RiskEngine[Risk Signals + Rules + ML Aggregator]
        RiskEngine --> AIInvestigator[AI Investigator - Gemini Explanation Only]
    end

    subgraph Frontend [React Operations Console]
        EvalAPI --> ModelEvalPage[Model Evaluation Page /model-evaluation]
        RiskEngine --> Simulator[Interactive Transaction Simulator /simulator]
    end
```

---

## 2. Programmatic Held-Out Test Set Evaluation

The machine learning evaluation pipeline is 100% reproducible and programmatically calculated:

1. **Stratified Split**: Dataset is split into **Training (70%)**, **Validation (15%)**, and **Held-Out Test Set (15%)**.
2. **Untouched Test Set**: The 15% held-out test set is NEVER used for training, feature selection, or hyperparameter tuning.
3. **Metrics Calculation (`ml/evaluate.py`)**:
   - `Precision = TP / (TP + FP)`
   - `Recall = TP / (TP + FN)`
   - `F1 Score = 2 * (Precision * Recall) / (Precision + Recall)`
   - `Accuracy = (TP + TN) / (TP + FP + TN + FN)`
   - `False Positive Rate (FPR) = FP / (FP + TN)`
   - `False Negative Rate (FNR) = FN / (FN + TP)`
4. **Estimated Business Cost Impact**:
   - $\text{Estimated False Positive Cost} = FP_{count} \times \text{Average Legitimate Transaction Amount}$
   - $\text{Estimated Fraud Loss} = FN_{count} \times \text{Average Fraud Transaction Amount}$
   - $\text{Net Saved Merchant Capital} = TP_{volume} - FP_{cost}$

---

## 3. Feature Mapping Layer (`ml/inference.py`)

Simulator inputs are mapped to derived PCA benchmark features before executing `model.predict_proba()`:

```
Simulator Inputs (amount, velocity, failed_attempts, device, location, proxy_ip)
       │
       ▼
Derived PCA Features (V1..V28, Amount, Time)
       │
       ▼
RandomForestClassifier.predict_proba()
       │
       ▼
ML Fraud Anomaly Score (0 - 100%)
```

---

## 4. Defense-Only Scope & Gemini Efficiency

- **Classification Responsibility**: Handled 100% by the Random Forest model and deterministic risk rules.
- **AI Role**: Gemini LLM is used **strictly for explanation and analyst assistance** (`summary`, `evidence`, `next_steps`, `chat`).
- **Offline Fallback**: If `GEMINI_API_KEY` is missing or on API timeout, the **Deterministic Fallback Investigator** executes seamlessly.
