# RiskPilot AI

### Autonomous Payment Risk Intelligence Platform

RiskPilot AI is an AI-powered payment risk intelligence platform that combines **Scikit-Learn machine learning**, **deterministic financial rules**, and **an autonomous Gemini AI investigation agent** to analyze payment transaction telemetry in real time, calculate composite risk scores, recommend automated decisions (`APPROVE` / `REVIEW` / `BLOCK`), and synthesize transparent fraud dossiers for risk analysts.

Built for the **Razorpay AI Buildathon — Track 02: AI Risk Manager**.

---

## 🚀 Live Demo

| Service | Environment | Live Link |
| :--- | :--- | :--- |
| **Frontend Operations Console** | Render Static Site | 🔗 [https://riskpilot-ai-frontend.onrender.com](https://riskpilot-ai-frontend.onrender.com) |
| **Backend REST API Health** | Render Web Service | 🔗 [https://riskpilot-ai-backend.onrender.com/api/health](https://riskpilot-ai-backend.onrender.com/api/health) |
| **Interactive API Documentation** | Swagger UI / OpenAPI | 🔗 [https://riskpilot-ai-backend.onrender.com/docs](https://riskpilot-ai-backend.onrender.com/docs) |
| **Held-Out Model Evaluation** | JSON Stream | 🔗 [https://riskpilot-ai-backend.onrender.com/api/model/evaluation](https://riskpilot-ai-backend.onrender.com/api/model/evaluation) |

The React frontend communicates directly with the deployed FastAPI backend to perform live inference, render real-time risk analytics, display held-out model metrics, execute interactive payment simulations, and manage human-in-the-loop review queues.

---

## 🎯 Problem

Digital payment infrastructure and online merchants face complex risk management challenges:

- **Fraudulent Transactions**: Card-not-present (CNP) exploits, stolen card credentials, and high-velocity fraud attacks lead to direct financial loss and chargeback penalty fees.
- **False Positives & Customer Friction**: Overly conservative static rule sets reject legitimate high-value customers, resulting in lost revenue and customer churn.
- **Analyst Operational Overhead**: Risk operation teams are overwhelmed by flagged alerts and spend excessive time manually investigating raw telemetry data without structured AI assistance.
- **Explainability Deficit**: Black-box scoring models often fail to provide clear, actionable risk rationales required for auditability and manual review routing.
- **Risk Prioritization**: Inability to rank and filter incoming payment transactions dynamically based on risk severity tiers.

---

## 💡 Solution

RiskPilot AI addresses these challenges through a hybrid, multi-layered risk intelligence platform:

- **ML-Based Risk Scoring**: Uses a Scikit-Learn Random Forest model to calculate real-time fraud probability from transaction telemetry features.
- **Rule-Based Risk Analysis**: Executes deterministic financial rules for hard bounds (e.g., velocity spikes, high-risk proxy locations, consecutive failed auth attempts).
- **Multi-Signal Risk Engine**: Aggregates 8 independent behavioral, network, and device telemetry signals into a composite score (0–100) and severity tier (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`).
- **AI-Assisted Investigation**: Leverages the Gemini API to synthesize natural-language fraud summaries, highlight primary evidence, suggest next steps, and answer analyst questions via an interactive drawer assistant.
- **Deterministic Fallback**: Automatically switches to a local rule-based explanation engine if LLM API keys are absent or rate-limited.
- **Human-in-the-Loop Review Queue**: Routes borderline or high-risk payments to a dedicated queue where analysts can approve, block, or request MFA verification.
- **Interactive Simulation Laboratory**: Enables testing of custom payment vectors or pre-set scenarios (*Normal Payment*, *Suspicious High Value*, *Rapid Velocity Attack*, *Failed Attempt Surge*, *VIP Customer*).
- **Programmatic Model Evaluation**: Computes precision, recall, F1, accuracy, FPR, FNR, confusion matrix, and estimated business costs on a 15% held-out test split.
- **Audit Logging**: Records all automated risk decisions, ML scores, rule triggers, and human analyst overrides in persistent storage.

---

## ✨ Core Capabilities

- **Real-Time Composite Scoring**: Combines rule engine flags, ML probability, and signal risk weights into a unified score (0–100).
- **Automated Decision Engine**: Recommends `APPROVE`, `MANUAL REVIEW`, or `BLOCK` actions based on risk threshold boundaries.
- **Explainable Anomaly Reports**: Generates structured fraud dossiers explaining exact baseline deviations (e.g., amount velocity, device mismatches).
- **Contextual Q&A Assistant**: Slide-over drawer for natural language chat grounded in transaction telemetry payload data.
- **Programmatic Held-Out Evaluation**: Reproducible evaluation pipeline on a strictly untouched 15% test set with zero hardcoded values.
- **Financial Cost Modeling**: Calculates estimated False Positive Cost, Uncaught Fraud Loss, and Net Saved Merchant Capital.
- **Threshold Analysis**: Interactive curve plotting Precision, Recall, and cost trade-offs across classification thresholds ($0.10 \dots 0.90$).
- **Manual Decision Overrides**: Analyst workspace for overriding system decisions with optional verification requirements.
- **Compliance Audit Trail**: Persistent logging of system evaluations, actors, timestamps, and model version metadata.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    User([Analyst / Operator]) -->|HTTPS| Frontend[React 19 Operations Console]
    Frontend -->|REST API| FastAPI[FastAPI Backend Engine]

    subgraph Backend Core
        FastAPI --> Auth[CORS & Settings Middleware]
        FastAPI --> Routers[API Routers]

        Routers --> SignalEngine[Multi-Signal Aggregator]
        Routers --> RuleEngine[Deterministic Rule Engine]
        Routers --> MLEngine[Scikit-Learn Inference Engine]
        
        MLEngine -->|predict_proba| ModelArtifacts[(model.joblib & scaler.joblib)]
        
        SignalEngine --> RiskScore[Composite Risk Score 0-100]
        RuleEngine --> RiskScore
        MLEngine --> RiskScore
        
        RiskScore --> AIInvestigator[Gemini AI Investigator Agent]
        AIInvestigator -->|Fallback if Offline| DeterministicAgent[Deterministic Fallback]
    end

    subgraph Data & Persistence
        FastAPI --> Database[(SQLite / PostgreSQL via SQLAlchemy)]
        Database --> AuditLogs[System Audit Trail]
        Database --> ReviewQueue[Review Queue Workspace]
    end
```

---

## 🧠 Machine Learning Pipeline

The machine learning workflow is implemented across dedicated modules in the `ml/` directory:

1. **Data Source**: Uses an anonymized credit card fraud benchmark dataset (`ml/creditcard_fraud_dataset.csv`).
2. **Data Loading (`ml/data_loader.py`)**: Loads benchmark data or generates baseline transaction distributions with realistic feature variations.
3. **Preprocessing & Splitting (`ml/preprocessing.py`)**: Applies standard feature scaling and performs a stratified split:
   - **Training Set**: 70%
   - **Validation Set**: 15%
   - **Held-Out Test Set**: 15% (strictly untouched during training and hyperparameter tuning)
4. **Feature Engineering**: Derives PCA feature vectors ($V_1 \dots V_{28}$) and scaled amount/time parameters.
5. **Model Training (`ml/train.py`)**: Trains a `RandomForestClassifier` (100 estimators, max depth 10, balanced class weighting) on the 70% training split.
6. **Model Serialization**: Saves trained model (`model.joblib`), scaler (`scaler.joblib`), and split datasets (`train_split.csv`, `val_split.csv`, `test_split.csv`) to `backend/app/ml_artifacts/`.
7. **Inference Mapping (`ml/inference.py`)**: Maps live payment simulation inputs (`amount`, `velocity`, `failed_attempts`, `device`, `location`, `proxy_ip`) to derived feature representations before calling `model.predict_proba()`.
8. **Backend Integration**: FastAPI imports the trained artifacts on startup for low-latency live probability inference.

---

## 🔬 Model Evaluation

Model evaluation is computed programmatically by `ml/evaluate.py` on the **15% held-out test set** (2,250 samples, 17 fraud cases, 2,233 legitimate cases). Results are saved to `backend/app/ml_artifacts/ml_evaluation.json` and served via `GET /api/model/evaluation`.

### Programmatic Held-Out Test Set Metrics ($t = 0.50$)

| Metric | Programmatic Value | Formula / Description |
| :--- | :--- | :--- |
| **Precision** | **100.0%** | Proportion of true fraud among model flags ($TP / (TP + FP)$) |
| **Recall (Sensitivity)** | **23.53%** | Proportion of actual fraud caught ($TP / (TP + FN)$) |
| **F1 Score** | **38.10%** | Harmonic mean of Precision and Recall |
| **Accuracy** | **99.42%** | Overall correct classification rate |
| **False Positive Rate** | **0.00%** | Legitimate payments incorrectly flagged ($FP / (FP + TN)$) |
| **False Negative Rate** | **76.47%** | Missed fraud payments ($FN / (FN + TP)$) |

### Programmatic Confusion Matrix ($t = 0.50$)

| | Predicted Legitimate | Predicted Fraud |
| :--- | :--- | :--- |
| **Actual Legitimate** | **TN = 2,233** | **FP = 0** |
| **Actual Fraud** | **FN = 13** | **TP = 4** |

### Financial Cost Impact Analysis

- **Estimated False Positive Cost**: **$0.00** ($FP \times \text{Avg Legitimate Value } \$101.73$)
- **Estimated Uncaught Fraud Loss**: **$2,500.19** ($FN \times \text{Avg Fraud Value } \$190.93$)
- **Net Saved Merchant Capital**: **$745.62** (Prevented fraud volume minus false positive friction cost)

---

## 🔄 Risk Analysis Workflow

The operational flow for analyzing payment transactions follows 6 structured steps:

1. **Transaction Telemetry Ingestion**: Payment parameters (amount, customer baseline, payment method, device ID, IP address, 24h velocity, failed auth count) enter via API or simulation sandbox.
2. **Signal & Rule Evaluation**: The Risk Signal Engine evaluates 8 independent telemetry vectors, while the Rule Engine checks for hard limit violations (e.g., extreme velocity, proxy IP usage).
3. **ML Probability Calculation**: Telemetry features are passed through `ml/inference.py` to obtain `model.predict_proba()` from the Random Forest classifier.
4. **Score Aggregation & Decisioning**: Signal weights, rule outputs, and ML probability are normalized into a composite risk score (0–100) and mapped to an automated decision (`APPROVE`, `MANUAL REVIEW`, or `BLOCK`).
5. **AI Investigation Synthesis**: The Gemini AI Investigator (or deterministic fallback) generates a natural-language summary, key evidence list, recommended next steps, and opens a slide-over Q&A chat drawer.
6. **Review Routing & Audit Logging**: High-risk payments are placed in the Review Queue for human analyst evaluation (`APPROVE` / `BLOCK` / `VERIFY`). All evaluations and overrides are recorded in system audit log storage.

---

## 🛠️ Tech Stack

| Layer | Technology | Version | Usage |
| :--- | :--- | :--- | :--- |
| **Frontend** | React | 19.2 | Single-page application framework |
| **Language** | TypeScript | 6.0 | Type-safe frontend component architecture |
| **Build Tool** | Vite | 8.2 | Fast frontend bundling and dev server |
| **Routing** | React Router | 7.18 | Client-side routing (`/`, `/transactions`, `/model-evaluation`, `/simulator`, etc.) |
| **Styling** | Tailwind CSS | 4.3 | Utility-first dark technical console design |
| **UI Components** | Lucide React | 1.33 | Technical system iconography |
| **Motion** | GSAP | 3.15 | Page entry animations and transition effects |
| **Data Viz** | Recharts | 3.10 | Area charts, distribution pies, threshold curves |
| **Backend** | FastAPI | 0.115 | Asynchronous REST API framework |
| **Language** | Python | 3.13 | Backend runtime & ML execution |
| **Validation** | Pydantic | 2.6 | Data validation & settings management |
| **ORM & DB** | SQLAlchemy | 2.0 | Database ORM (SQLite local / PostgreSQL prod) |
| **Machine Learning** | Scikit-Learn | 1.4 | Random Forest model training & inference |
| **Data Processing** | Pandas / NumPy | 2.2 / 1.26 | Data wrangling & array operations |
| **Serialization** | Joblib | 1.3 | Model and scaler artifact persistence |
| **Testing** | Pytest | 8.0 | Asynchronous API and engine unit tests |
| **Deployment** | Render | Static + Web | Hosted static frontend & Python web service |

---

## 📁 Project Structure

```
RiskPilot-AI/
├── backend/
│   ├── app/
│   │   ├── db/                 # Database initialization & SQLAlchemy models
│   │   ├── ml_artifacts/       # Trained model.joblib, scaler.joblib, ml_evaluation.json
│   │   ├── routers/            # FastAPI API routers
│   │   │   ├── audit_logs.py
│   │   │   ├── dashboard.py
│   │   │   ├── investigations.py
│   │   │   ├── model_evaluation.py
│   │   │   ├── review_queue.py
│   │   │   ├── simulation.py
│   │   │   └── transactions.py
│   │   ├── schemas/            # Pydantic schemas
│   │   ├── services/           # Risk Engine, Rule Engine, ML Engine, AI Investigator
│   │   ├── config.py           # Environment settings loader
│   │   └── main.py             # FastAPI application entrypoint
│   ├── requirements.txt        # Backend dependencies
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/         # Header, Sidebar, RiskBadge
│   │   ├── config/             # Centralized API configuration (api.ts)
│   │   ├── pages/              # Dashboard, Transactions, Investigation, Evaluation, Queue, Audit, Simulator
│   │   ├── types/              # TypeScript interfaces
│   │   └── App.tsx             # Root router component
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── ml/
│   ├── data_loader.py          # Benchmark dataset loader
│   ├── preprocessing.py        # 70/15/15 train/val/test data splitting
│   ├── train.py                # Random Forest model training script
│   ├── evaluate.py             # Held-out evaluation script
│   ├── metrics.py              # Precision, Recall, confusion matrix & cost formulas
│   └── inference.py            # Feature mapper for live inference
├── tests/                      # Automated Pytest suite (11 tests)
├── docs/                       # Architecture documentation & Mermaid diagrams
├── scripts/                    # Database seeding scripts (seed_db.py)
├── render.yaml                 # Render backend & static site deployment specification
├── docker-compose.yml          # Container orchestration specification
├── .env.example                # Global environment template
└── README.md
```

---

## 🔌 API

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health check and Gemini API configuration status |
| `GET` | `/api/dashboard` | Dashboard metrics, 7-day risk trend, severity breakdown, recent flagged feed |
| `GET` | `/api/transactions` | Paginated transaction monitor with search, decision, and risk level filters |
| `GET` | `/api/transactions/{id}` | Single transaction record details |
| `GET` | `/api/investigations/{id}` | Full risk report, signal scores, triggered rules, ML score, AI summary |
| `POST` | `/api/investigations/{id}/chat` | Contextual Q&A chat assistant for transaction telemetry payloads |
| `POST` | `/api/simulate` | Live transaction simulation inference and execution pipeline stepper |
| `GET` | `/api/model/evaluation` | Programmatic held-out test set metrics, confusion matrix, threshold curve |
| `GET` | `/api/review-queue` | Pending analyst review cases |
| `POST` | `/api/review-queue/{id}/decision` | Analyst manual decision override (`APPROVED`, `BLOCKED`, `VERIFICATION_REQUESTED`) |
| `GET` | `/api/audit-logs` | Immutable security audit trail records |

---

## 💻 Local Development

### 1. Environment Setup
Clone the repository and copy the environment template:
```bash
git clone https://github.com/chiragdebugs/RiskPilot-AI.git
cd RiskPilot-AI
cp .env.example .env
```

### 2. Backend Setup & ML Model Training
```bash
# Create and activate Python virtual environment
python3 -m venv backend/venv
source backend/venv/bin/activate

# Install backend dependencies
pip install -r backend/requirements.txt

# Run ML Training & Held-Out Test Evaluation
python ml/train.py
python ml/evaluate.py

# Seed database with sample transactions
python scripts/seed_db.py

# Start FastAPI backend server (Port 8000)
PYTHONPATH=. uvicorn app.main:app --app-dir backend --reload --port 8000
```

### 3. Frontend Setup
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```

The React console will be accessible at `http://localhost:3001` and interactive Swagger API documentation at `http://localhost:8000/docs`.

---

## 🧪 Automated Testing

Execute the complete automated unit and integration test suite:
```bash
PYTHONPATH=. backend/venv/bin/pytest tests/ -v
```

Passed tests (11/11):
- `test_deterministic_fallback_investigator`
- `test_health_check`
- `test_dashboard_api`
- `test_transactions_api`
- `test_simulation_api`
- `test_audit_logs_api`
- `test_programmatic_metrics_calculation`
- `test_model_evaluation_api`
- `test_risk_signal_evaluation_normal`
- `test_risk_signal_evaluation_anomaly`
- `test_rule_engine_evaluations`

---

## ⚙️ Environment Variables

| Variable | Scope | Default | Description |
| :--- | :--- | :--- | :--- |
| `ENVIRONMENT` | Backend | `demo` | Environment mode (`demo` / `production`) |
| `DATABASE_URL` | Backend | `sqlite:///./riskpilot.db` | Database connection URL |
| `GEMINI_API_KEY` | Backend | `""` | Optional Google Gemini API key for AI investigator |
| `LLM_MODEL` | Backend | `gemini-2.5-flash` | Gemini model identifier |
| `VITE_API_URL` | Frontend | `""` | Optional production API base URL (empty uses Vite dev proxy) |

---

## ⚠️ Limitations & Disclaimer

- **Dataset Scope**: Model training and evaluation use an anonymized credit card fraud benchmark dataset (`ml/creditcard_fraud_dataset.csv`).
- **Demonstration Scope**: RiskPilot AI is developed for demonstration and technical research purposes. It is not connected to live banking clearing networks or card processing gateways.
- **Audit Persistence**: System audit logs are stored in a relational database (`riskpilot.db`) for tracking analyst actions. Production financial infrastructure would require distributed, cryptographically signed immutable ledgers.
- **Programmatic Metrics**: All metrics displayed on the Model Evaluation page are calculated programmatically from the held-out test split via `ml/evaluate.py`. They reflect model performance on the benchmark dataset under the specified 70/15/15 split policy.

---

## 📄 License & Acknowledgments

Distributed under the **MIT License**.

Built for the **Razorpay AI Buildathon — Track 02: AI Risk Manager**.
