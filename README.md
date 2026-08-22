# RiskPilot AI — Autonomous Payment Risk Intelligence Platform

> **Razorpay AI Buildathon — Track 02: AI Risk Manager**

RiskPilot AI is an enterprise-grade defensive payment fraud detection platform built for the **Razorpay AI Buildathon Track 02**. Its core objective is to **"Stop the merchant losing money to fraud, returns and chargebacks"** by detecting potentially fraudulent transactions, minimizing unnecessary blocking of legitimate customers (false positives), and providing transparent, explainable decisioning.

---

## 🏆 Razorpay AI Buildathon — Track 02 Highlights

* **Real ML Classifier & Programmatic Evaluation**: Uses a Scikit-Learn Random Forest model trained on a benchmark credit card fraud dataset. Metrics are calculated **programmatically on a 15% held-out test set** (strictly untouched during training and tuning). Zero hardcoded metrics.
* **Business Cost Impact Modeling**:
  - **Estimated False Positive Cost**: Calculates the financial impact of customer friction and lost revenue ($FP_{count} \times \text{Average Legitimate Payment Value}$).
  - **Estimated Fraud Loss**: Calculates uncaught chargeback loss ($FN_{count} \times \text{Average Fraud Payment Value}$).
  - **Net Saved Capital**: Total prevented fraud minus customer friction cost.
* **Threshold Analysis & Tradeoff Curve**: Demonstrates the real-world trade-off between Precision, Recall, False Positives, and False Negatives across classification thresholds ($0.10 \dots 0.90$).
* **Feature Mapping Layer**: Maps user inputs in the **Simulate Payment** sandbox (`amount`, `velocity`, `failed_attempts`, `device`, `location`, `proxy_ip`) to derived model features for live real-time `model.predict_proba()` inference.
* **Explainable AI Agent & Deterministic Fallback**: Gemini LLM is used **strictly for explanation and analyst assistance** (never as the sole classifier). Features a **Deterministic Fallback Investigator** if no API key is present or on API timeout.
* **Strictly Defensive Scope**: Focuses 100% on fraud detection, risk mitigation, false positive reduction, and compliance auditability.

---

## 🚀 Application Navigation & Main Pages

1. **Dashboard (`/`)**: Real-time risk ops console with total volume, fraud rate, amount at risk, 7-day risk trend charts, risk distribution donut, recent flagged activity, and AI alerts.
2. **Transaction Monitor (`/transactions`)**: Data table with real-time search, multi-axis filters (Decision, Risk Level), sorting, and pagination.
3. **Model Evaluation (`/model-evaluation`)**: Dedicated Track 02 evaluation dashboard showing held-out test set metrics (Precision, Recall, F1, Accuracy, FPR, FNR), visual 2x2 Confusion Matrix, Estimated Business Costs, interactive Threshold Analysis chart, and honest Model Disclosures.
4. **Transaction Details & Deep-Dive (`/investigation/:id`)**: Detailed risk breakdown showing signal explanations, triggered rules, ML feature importances, AI Investigator report, and an interactive **Ask AI Assistant** drawer.
5. **Review Queue (`/review-queue`)**: Human-in-the-loop manual review workspace to approve, block, or request MFA verification.
6. **Audit Logs (`/audit-logs`)**: Compliance log viewer recording immutable system evaluation records.
7. **Simulate Payment (`/simulator`)**: Live sandbox featuring 5 pre-defined demo scenarios for 2-minute buildathon pitches.

---

## 🛠️ Tech Stack

* **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts, React Router v6.
* **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy, SQLite (local) / PostgreSQL (production).
* **AI & Machine Learning**: Scikit-Learn, Pandas, NumPy, Joblib, Gemini REST API.
* **Testing**: Pytest, Pytest-Asyncio, FastAPI TestClient.

---

## 📁 Pipeline & Monorepo Structure

```
riskpilot-ai/
├── ml/                         # Track 02 Machine Learning Pipeline
│   ├── data_loader.py          # Benchmark credit card dataset loader
│   ├── preprocessing.py        # 70% Train / 15% Val / 15% Held-Out Test split
│   ├── train.py                # RandomForest model training script
│   ├── evaluate.py             # Evaluates ONCE on held-out test set -> ml_evaluation.json
│   ├── metrics.py              # Programmatic Precision, Recall, FP Cost calculations
│   └── inference.py            # Feature mapping layer for live simulator inference
├── backend/
│   ├── app/
│   │   ├── ml_artifacts/       # Trained joblib model & exported ml_evaluation.json
│   │   ├── routers/            # API endpoints (dashboard, tx, simulate, audit, model_evaluation)
│   │   ├── services/           # Risk Engine, Rule Engine, ML Engine, AI Investigator, Chat
│   │   └── main.py             # FastAPI entrypoint
├── frontend/                   # React + TypeScript + Vite + Tailwind CSS app
├── docs/                       # Architecture document & Mermaid flowcharts
├── tests/                      # Pytest automated test suite (11 passing tests)
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## ⚡ Quickstart Setup Guide

### 1. Environment Setup
```bash
cp .env.example .env
```
*(Optional: Add `GEMINI_API_KEY=your_key` in `.env` for Gemini LLM explanation synthesis. If blank, Deterministic Fallback activates automatically).*

### 2. ML Pipeline & Database Seeding
```bash
python3 -m venv backend/venv
source backend/venv/bin/activate
pip install -r backend/requirements.txt

# Run ML Training & Held-Out Test Evaluation
python ml/train.py
python ml/evaluate.py

# Seed 100+ transaction records
python scripts/seed_db.py
```

### 3. Launch Backend & Frontend Servers
```bash
# Backend (Port 8000)
uvicorn app.main:app --app-dir backend --reload --port 8000

# Frontend (Port 3001)
cd frontend
npm install
npm run dev
```
Access the web app at `http://localhost:3001` and interactive API docs at `http://localhost:8000/docs`.

---

## 🧪 Automated Testing

Run the full Pytest suite:
```bash
backend/venv/bin/pytest tests/ -v
```

---

## 🎯 Evaluator 6-Step Demo Pitch Flow

1. **Dashboard**: Open `http://localhost:3001/`. Show total transactions, fraud rate, amount at risk, and AI alerts.
2. **Model Evaluation**: Open **Model Evaluation** (`/model-evaluation`). Show programmatic metrics on the 15% **held-out test set** (Precision, Recall, Confusion Matrix, FP Cost vs Fraud Loss, Threshold Tradeoff Curve).
3. **Interactive Detection**: Open **Simulate Payment** (`/simulator`). Select **2. Suspicious High Value** ($4,850 watch, new device, RO). Click **Analyze Transaction Pipeline**. Show the live 5-step execution stepper.
4. **Deep-Dive & AI Agent**: Show the risk score, signal breakdown (*"8.4x higher than baseline"*), ML feature importances, and AI Investigator report. Click **Ask AI Assistant** for contextual Q&A.
5. **Human Review**: Navigate to **Review Queue**. Show manual analyst decisioning (`APPROVE` / `BLOCK` / `VERIFY`).
6. **Audit Trail**: Open **Audit Logs**. Show the immutable compliance log entry.

---

## ⚠️ Disclaimer & Honest Limitations

* **Held-Out Test Metrics**: Metrics displayed on the Model Evaluation page are programmatically generated by `ml/evaluate.py` on an untouched 15% test set.
* **Class Imbalance**: Benchmark dataset exhibits ~0.2% - 0.5% fraud density.
* **Demo Sandbox**: Built for hackathon evaluation and research demonstration. Does not process live card network payments.
