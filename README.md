# RiskPilot AI

**Explainable Payment Risk Intelligence & Fraud Investigation Workbench**

RiskPilot AI is a full-stack payment risk intelligence demonstration platform combining behavioral signal telemetry, deterministic financial rule guardrails, a synthetic-benchmark Scikit-Learn classifier, and grounded Gemini AI investigation synthesis (with automatic deterministic fallback) inside one unified interface.

> **Demonstration Disclaimer:** RiskPilot AI is a technical and analytical demonstration built for the Razorpay AI Buildathon (Track 02: AI Risk Manager). Machine learning training, evaluation metrics, and seeded transactions use synthetic data. The platform is **not** a production financial fraud prevention service and is **not** integrated with live payment gateways, card networks, or banking clearing rails.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Key Features](#3-key-features)
4. [Screenshots](#4-screenshots)
5. [Application Routes](#5-application-routes)
6. [Technology Stack](#6-technology-stack)
7. [System Architecture](#7-system-architecture)
8. [Risk-Scoring Pipeline](#8-risk-scoring-pipeline)
9. [Machine-Learning Methodology & Limitations](#9-machine-learning-methodology--limitations)
10. [Backend Setup](#10-backend-setup)
11. [Frontend Setup](#11-frontend-setup)
12. [Environment Variables](#12-environment-variables)
13. [Local Development](#13-local-development)
14. [Testing & Build Verification](#14-testing--build-verification)
15. [Deployment Architecture](#15-deployment-architecture)
16. [Security Considerations & Demo Limitations](#16-security-considerations--demo-limitations)
17. [Project Structure](#17-project-structure)
18. [Future Improvements](#18-future-improvements)
19. [License](#19-license)

---

## 1. Project Overview

RiskPilot AI evaluates incoming payment transaction payloads through a transparent multi-layer pipeline and exposes operational workflows across eight integrated routes: an interactive 3D landing showcase, an aggregated operations console, a searchable transaction ledger, per-transaction investigation dossiers with conversational Q&A, a held-out ML threshold evaluation view, a human-in-the-loop review queue, an immutable audit log table, and an interactive scenario simulator.

---

## 2. Problem Statement

Payment risk teams routinely confront four operational bottlenecks:

- **Opaque Risk Scores:** Black-box classifiers rarely break down why an alert fired across behavioral signals, business rules, and statistical probability.
- **High-Value Legitimate Friction:** Rigid static thresholds block valid enterprise or VIP transactions when baseline spend context is ignored.
- **Triage & Context Switching:** Analysts lose investigation velocity correlating raw device/network fields, velocity history, and rule violations across disconnected views.
- **Compliance Traceability:** Manual decision overrides must remain auditable alongside automated verdicts and system provenance.

---

## 3. Key Features

- **Unified Composite Scoring (`75% Signals + 25% ML + Rule Floors`):** Combines 8 weighted behavioral telemetry vectors, synthetic RandomForest probability, additive rule boosts, and mandatory policy floors into a bounded `0–100` score.
- **7 Deterministic Financial Guardrails:** Evaluates high-risk amount ratios, 24-hour velocity spikes, repeated failed authentication attempts, anonymizing proxy/VPN subnets, new devices, immature accounts, and cross-border anomalies.
- **Gemini AI Dossier & Grounded Q&A:** Synthesizes executive summaries, supporting evidence bullets, recommended next steps, and transaction-scoped Q&A chat using `x-goog-api-key` header auth, automatically switching to a deterministic template engine if `GEMINI_API_KEY` is absent or unavailable.
- **Interactive 3D Clearing Sculpture:** Custom Three.js (`MeshPhysicalMaterial` + studio lighting) hero centerpiece illustrating transaction flow paths diverging across clearing states, paired with responsive WebGL fallback and `prefers-reduced-motion` support.
- **Interactive Scenario Simulator:** Includes 5 calibrated presets (*Normal Payment*, *Suspicious High Val*, *Rapid Velocity*, *Failed Attempts*, *VIP High Value*) plus full manual field override without silent overwriting.
- **Human Review Queue & Override Audit:** Supports `APPROVE`, `BLOCK`, and `VERIFY MFA` analyst overrides logged atomically with timestamp, actor, and compliance justification.
- **Held-Out Model Calibration View:** Visualizes synthetic confusion matrices, illustrative cost calculations, and Precision/Recall/F1 curves across thresholds `0.10–0.90`.

---

## 4. Screenshots

Screenshots are not committed directly to source control to keep the repository lightweight. Add verified captures under `docs/screenshots/` if you wish to render them directly in GitHub:

| View | Route | Placeholder Path |
| :--- | :--- | :--- |
| Landing Page & 3D Hero | `/` | `docs/screenshots/landing-hero.png` (pending local capture) |
| Operations Console | `/dashboard` | `docs/screenshots/operations-console.png` (pending local capture) |
| Transaction Telemetry Ledger | `/transactions` | `docs/screenshots/transactions-ledger.png` (pending local capture) |
| Investigation Dossier & AI Drawer | `/investigation/:transactionId` | `docs/screenshots/investigation-dossier.png` (pending local capture) |
| Model Evaluation & Thresholds | `/model-evaluation` | `docs/screenshots/model-evaluation.png` (pending local capture) |
| Manual Review Queue | `/review-queue` | `docs/screenshots/review-queue.png` (pending local capture) |
| Compliance Audit Trail | `/audit-logs` | `docs/screenshots/audit-logs.png` (pending local capture) |
| Risk Engine Simulator | `/simulator` | `docs/screenshots/simulator.png` (pending local capture) |

---

## 5. Application Routes

| Route | Component | Purpose |
| :--- | :--- | :--- |
| `/` | `LandingPage` | Editorial studio hero, interactive 3D clearing chamber, live API telemetry, and workspace directory |
| `/dashboard` | `DashboardPage` | Operations Console displaying settled vs at-risk capital, approval mix, 7-day trends, severity donut, flagged feed, and system alerts |
| `/transactions` | `TransactionsPage` | Server-paginated ledger with debounced search, decision/severity filtering, sorting, and dossier navigation |
| `/investigation/:transactionId` | `TransactionDetailPage` | Detailed breakdown of Composite v2 or legacy score provenance, 8 risk signals, 7 rules, PCA shift sensitivities, and AI chat drawer |
| `/model-evaluation` | `ModelEvaluationPage` | Synthetic benchmark disclosures, threshold cutoff selector, confusion matrix, illustrative capital impact, and metric tradeoff curves |
| `/review-queue` | `ReviewQueuePage` | Human-in-the-loop queue filtered by status (`PENDING`, `APPROVED`, `BLOCKED`, `VERIFICATION_REQUESTED`) with override dialog |
| `/audit-logs` | `AuditLogsPage` | Paginated (`X-Total-Count`) event audit trail across automated evaluations and manual review overrides |
| `/simulator` | `SimulationPage` | Presets and custom payload editor running transactions live through the 6-step pipeline |

---

## 6. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Core** | React `19.2`, TypeScript `~6.0`, Vite `8.2`, React Router `7.18` |
| **Styling & Motion** | Tailwind CSS `4.3`, Framer Motion `15.0`, Lucide React `1.33`, Google Fonts (`Bricolage Grotesque`, `Plus Jakarta Sans`, `IBM Plex Mono`) |
| **3D & Visualization** | Three.js `0.187` (`RoomEnvironment`, `MeshPhysicalMaterial`), Recharts `3.10` |
| **Backend API** | FastAPI `>=0.110`, Uvicorn, Pydantic v2 & `pydantic-settings`, HTTPX |
| **Persistence** | SQLAlchemy `2.0` (`sqlite` default locally, `psycopg2-binary` for PostgreSQL) |
| **Machine Learning** | Scikit-Learn `1.8.0`, NumPy, Pandas, Joblib |
| **Testing & Lint** | Pytest, FastAPI `TestClient`, TypeScript (`tsc -b`), `oxlint` |

---

## 7. System Architecture

```mermaid
flowchart TD
    User([Risk Analyst]) -->|HTTPS| SPA[React 19 + TypeScript SPA]
    SPA -->|REST + X-API-Key optional| API[FastAPI Backend]

    subgraph Risk Evaluation Pipeline
        API --> Sec[CORS Allowlist + Rate Limiter + Validation]
        Sec --> Signals[Signal Engine: 8 Vectors]
        Sec --> Rules[Rule Engine: 7 Rules]
        Sec --> ML[RandomForest Inference Engine]
        ML --> Artifacts[(model.joblib + scaler.joblib)]

        Signals --> Composite[Composite Score 0-100 + Policy Floors]
        Rules --> Composite
        ML --> Composite

        Composite --> Inv[Gemini AI Investigator via x-goog-api-key]
        Inv -->|Missing/Invalid Key| Fallback[Deterministic Fallback Rationale]
    end

    subgraph Persistence
        API --> DB[(SQLite Local / PostgreSQL Prod)]
        DB --> TxTable[Transactions, Signals, Rules]
        DB --> QueueTable[ReviewQueue & Investigations]
        DB --> AuditTable[AuditLog Provenance Trail]
    end
```

### Key REST Endpoints

- `GET /api/health` — Database connectivity and Gemini configuration boolean (`llm_configured`).
- `GET /api/dashboard` — KPI aggregates (`settled_volume`, `amount_at_risk`, `fraud_rate`), 7-day trends, severity counts, recent flagged items, and alerts.
- `GET /api/transactions` & `POST /api/transactions` — Paginated ledger queries and live transaction ingestion.
- `GET /api/transactions/{transaction_id}` — Transaction record lookup.
- `GET /api/investigations/{transaction_id}` — Complete dossier with score breakdown provenance (`is_legacy_scoring`).
- `POST /api/investigations/{transaction_id}/chat` — Grounded contextual Q&A (`RATE_LIMIT_CHAT_PER_MIN`).
- `POST /api/simulate` — Interactive scenario or manual telemetry simulation (`RATE_LIMIT_SIMULATE_PER_MIN`).
- `GET /api/model/evaluation` — Held-out synthetic evaluation payload and threshold curve.
- `GET /api/review-queue` & `POST /api/review-queue/{transaction_id}/decision` — Analyst triage list and atomic decision logging (`RATE_LIMIT_DECISION_PER_MIN`).
- `GET /api/audit-logs` — Filtered audit events with exposed `X-Total-Count` pagination header.

---

## 8. Risk-Scoring Pipeline

Implemented across `backend/app/services/risk_engine.py`, `rule_engine.py`, and `transaction_pipeline.py`:

1. **Behavioral Signal Engine (`0–100` normalized weighted sum, `0.75` blend weight):**
   - Evaluates 8 signals: `amount_deviation` (`0.22`), `velocity_risk` (`0.18`), `failed_attempts` (`0.15`), `device_trust` (`0.12`), `account_age` (`0.10`), `location_risk` (`0.10`), `payment_method` (`0.08`), and `ip_risk` (`0.05`).
2. **ML Inference Engine (`0–100` probability, `0.25` blend weight):**
   - Computes `predict_proba()` from the RandomForest model mapped from transaction inputs.
3. **Rule Engine Escalation (`<= 20.0` cap):**
   - Evaluates 7 deterministic rules (`HIGH` adds `+3.0`, `CRITICAL` adds `+5.0`, capped at `+20.0`, excluding summary rule `RULE_MULTI_SIGNAL_ESCALATION`).
4. **Policy Guardrail Floors:**
   - If `>= 2` CRITICAL rules and `>= 3` total core rules trigger: score is floored at **`80.0`** (`CRITICAL_MULTI_VECTOR_BLOCK_FLOOR`).
   - If `>= 1` CRITICAL rule or `>= 2` core rules trigger: score is floored at **`35.0`** (`RULE_ESCALATION_REVIEW_FLOOR`).
5. **Final Score-to-Decision Mapping (`get_risk_level_and_decision`):**
   - `80.0 – 100.0`: `CRITICAL` → `BLOCK`
   - `60.0 – 79.9`: `HIGH` → `REVIEW`
   - `35.0 – 59.9`: `MEDIUM` → `REVIEW`
   - `0.0 – 34.9`: `LOW` → `APPROVE`
6. **Stored Provenance Integrity:** `compute_score_breakdown_from_stored()` inspects explicit `AuditLog` Composite v2 metadata (`RuleBoost=` / `PolicyFloor=`) rather than recalculating legacy historical scores. Unprovenanced legacy records report `is_legacy_scoring = true` with `ml_weight = 0.0` and `policy_floor_applied = null`.

---

## 9. Machine-Learning Methodology & Limitations

- **Synthetic Training Data Disclosure:** `ml/data_loader.py` generates/loads a **15,000-row synthetic credit-card benchmark** (`0.8%` fraud prevalence) modeled on anonymized PCA-like features (`V1..V28`, `Amount`, `Time`, `Class`). It is **not** trained on real cardholder or Razorpay transaction data.
- **Training & Split Policy (`ml/preprocessing.py`, `ml/train.py`):** Stratified `70%` train (`10,500`), `15%` validation (`2,250`), and strictly untouched `15%` held-out test set (`2,250` rows: `17` fraud, `2,233` legitimate) using a `RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, class_weight="balanced")`.
- **Held-Out Synthetic Metrics at Threshold `0.50` (`ml/evaluate.py`):**
  - Precision: **100.0%** (`TP=4, FP=0`)
  - Recall: **23.53%** (`TP=4, FN=13`)
  - F1 Score: **38.10%**
  - Accuracy: **99.42%** (`FPR: 0.00%`, `FNR: 76.47%`)
  - Illustrative Synthetic Cost (on held-out split): False-positive friction `$0.00`, uncaught fraud loss `$2,500.19`, net prevented capital `$745.62`.
  - Moving the inspection threshold in `/model-evaluation` updates all metrics, confusion counts, and illustrative cost figures across `0.10–0.90`.
- **Important Methodological Limitations:**
  - Live simulator and API inputs (e.g., velocity, failed auth attempts, proxy IPs) are mapped into synthetic PCA feature shifts heuristically in `ml/inference.py`.
  - Per-transaction PCA sensitivity bars represent global RandomForest importances multiplied by local transaction feature shift magnitude—not formal SHAP attributions.

---

## 10. Backend Setup

```bash
python3 -m venv backend/venv
source backend/venv/bin/activate
pip install -r backend/requirements.txt
```

*(Optional)* Regenerate ML artifacts cleanly if modifying training code:

```bash
PYTHONPATH=. python ml/train.py
PYTHONPATH=. python ml/evaluate.py
```

---

## 11. Frontend Setup

```bash
cd frontend
npm install
```

Production build:

```bash
npm run build
```

---

## 12. Environment Variables

Copy `.env.example` to `.env` for local configuration. Never commit `.env` or secrets.

| Variable | Default / Example | Scope | Purpose |
| :--- | :--- | :--- | :--- |
| `ENVIRONMENT` | `demo` | Backend | Runtime environment mode |
| `ALLOWED_ORIGINS` | `http://localhost:3000,...` | Backend | Explicit CORS origin allowlist (never `*`) |
| `ALLOW_CREDENTIALS` | `False` | Backend | CORS credentials flag |
| `RATE_LIMIT_ENABLED` | `True` | Backend | Enables in-memory per-IP sliding-window limits |
| `RATE_LIMIT_SIMULATE_PER_MIN` | `20` | Backend | Per-minute cap on `/api/simulate` & `POST /api/transactions` |
| `RATE_LIMIT_CHAT_PER_MIN` | `30` | Backend | Per-minute cap on `/api/investigations/*/chat` |
| `RATE_LIMIT_DECISION_PER_MIN` | `30` | Backend | Per-minute cap on `/api/review-queue/*/decision` |
| `DEMO_WRITE_API_KEY` | `""` | Backend | Optional `X-API-Key` header guard for write endpoints |
| `DATABASE_URL` | `sqlite:///./riskpilot.db` | Backend | SQLite or PostgreSQL URL (`postgres://` auto-normalized) |
| `DB_AUTO_CREATE_TABLES` | `True` | Backend | Auto-create tables on startup |
| `AUTO_SEED_DEMO_DATA` | `False` | Backend | Opt-in idempotent seeding when DB is empty |
| `GEMINI_API_KEY` | `""` | Backend | Optional Google Gemini API key (`x-goog-api-key` header) |
| `LLM_MODEL` | `gemini-2.5-flash` | Backend | Gemini model ID |
| `VITE_API_URL` | `""` | Frontend | Production API host/URL (leave empty locally to use Vite `/api` proxy) |
| `SYSTEM_VERSION` | `1.0.0-sandbox` | Backend | Logged into audit entries |

---

## 13. Local Development

### Start the Backend (Port 8000)

```bash
# Seed an empty local database explicitly if desired
PYTHONPATH=. backend/venv/bin/python scripts/seed_db.py --count 40

# Run FastAPI server
cd backend
PYTHONPATH=.. ./venv/bin/python -m uvicorn app.main:app --reload --port 8000
```

Interactive OpenAPI docs: `http://localhost:8000/docs`

### Start the Frontend (Port 3000)

In a second terminal:

```bash
cd frontend
npm run dev
```

Frontend console: `http://localhost:3000` (Vite proxies `/api` requests to `http://localhost:8000`).

### Docker Compose Alternative

```bash
docker compose up --build
```

Launches PostgreSQL 15, the FastAPI backend (`8000`), and an Nginx-served frontend (`3000`) with SPA routing fallback.

---

## 14. Testing & Build Verification

Run backend unit & integration tests against an isolated temporary SQLite database (leaving any local `riskpilot.db` untouched):

```bash
DATABASE_URL=sqlite:////tmp/riskpilot_test.db GEMINI_API_KEY="" PYTHONPATH=. backend/venv/bin/python -m pytest tests/ -v
rm -f /tmp/riskpilot_test.db
```

Run frontend type checks, linter, and production bundle verification:

```bash
cd frontend
npx tsc -b --noEmit
npm run lint
npm run build
```

---

## 15. Deployment Architecture

Defined in `render.yaml` for Render:

- **`riskpilot-ai-backend` (Python Web Service):** Builds `backend/requirements.txt`, starts `cd backend && PYTHONPATH=.. uvicorn app.main:app --host 0.0.0.0 --port $PORT`, health-checks `/api/health`. Requires `DATABASE_URL` (Render PostgreSQL recommended for persistence across redeploys) and optional `GEMINI_API_KEY` / `ALLOWED_ORIGINS`.
- **`riskpilot-ai-frontend` (Static Site):** Builds `dist/` inside `frontend/`, injects `VITE_API_URL` via `fromService` (`https://` normalized in `frontend/src/config/api.ts`), and includes a wildcard SPA rewrite (`/* -> /index.html`) so deep links (`/transactions`, `/investigation/:id`, `/simulator`) survive page refreshes.

---

## 16. Security Considerations & Demo Limitations

- **API Key Hygiene:** Gemini requests authenticate via the `x-goog-api-key` HTTP header rather than URL query parameters, and exception handlers redact API keys/tokens from logs and responses.
- **CORS & Headers:** Uses explicit configurable `ALLOWED_ORIGINS`, keeps `ALLOW_CREDENTIALS=False` by default, exposes `X-Total-Count` for audit pagination, and sets baseline hardening headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- **Demo vs Production Gap:**
  - Mutation endpoints are open by default for public interactive demos unless `DEMO_WRITE_API_KEY` is configured (`X-API-Key`).
  - Rate limiting (`SlidingWindowRateLimiter`) uses in-memory per-process state suited for single-instance demos rather than distributed Redis enforcement.
  - Real production financial deployment requires full user authentication/RBAC, encrypted secret vaults, distributed rate limiting, tamper-evident append-only audit storage, and real card-network training labels.

---

## 17. Project Structure

```text
RiskPilot-AI/
├── backend/
│   ├── app/
│   │   ├── db/                 # SQLAlchemy engine, models, idempotent demo seeder
│   │   ├── ml_artifacts/       # model.joblib, scaler.joblib, metadata.joblib, ml_evaluation.json, CSV splits
│   │   ├── routers/            # dashboard, transactions, investigations, model_evaluation, review_queue, audit_logs, simulation
│   │   ├── schemas/            # Pydantic request/response contracts
│   │   ├── services/           # risk_engine, rule_engine, ml_engine, ai_investigator, chat_service, transaction_pipeline
│   │   ├── config.py           # Environment configuration & CORS parsing
│   │   ├── security.py         # Sliding-window rate limiter & optional X-API-Key guard
│   │   └── main.py             # FastAPI entrypoint, lifespan health, middleware
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/         # ErrorBoundary, PageHeader, RiskBadge
│   │   │   ├── landing/        # LandingNavbar, PaymentSculptureHero, RiskPilotLogo
│   │   │   └── layout/         # Header, Sidebar, WorkspaceLayout
│   │   ├── config/api.ts       # Retry-aware API client & base URL normalization
│   │   ├── pages/              # LandingPage, DashboardPage, TransactionsPage, TransactionDetailPage, ModelEvaluationPage, ReviewQueuePage, AuditLogsPage, SimulationPage
│   │   ├── App.tsx             # Code-split lazy router & Suspense fallbacks
│   │   ├── index.css           # Mineral Studio CSS variables & shared tokens
│   │   └── types.ts            # TypeScript API interfaces
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.ts
├── ml/                         # data_loader.py, preprocessing.py, train.py, evaluate.py, metrics.py, inference.py
├── scripts/seed_db.py          # Explicit CLI demo database seeder
├── tests/                      # 27 unit/integration/security/correctness tests across 7 files
├── docs/architecture.md        # Architecture notes
├── docker-compose.yml
├── render.yaml
├── .env.example
└── README.md
```

---

## 18. Future Improvements

- Train models on anonymized domain-authentic payment telemetry instead of synthetic PCA feature mappings, incorporating calibration plots and formal SHAP explanations.
- Add role-based authentication (JWT / OAuth) for analyst review overrides and tenant isolation.
- Replace in-memory per-process rate limiting with Redis-backed throttling across multi-worker deployments.
- Lazy-load `three` or split `RoomEnvironment` helpers to bring the landing-page 3D vendor chunk below Vite's `500 kB` raw threshold.

---

## 19. License

This repository is provided for demonstration and educational evaluation under MIT-compatible terms. Add a standalone `LICENSE` file before public open-source distribution.
