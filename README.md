# CyberLens — Quantitative Cyber Risk Quantification & Budget Optimizer

[![Vercel Deployment](https://img.shields.io/badge/Frontend-Vercel%20Live-brightgreen?logo=vercel&logoColor=white)](https://cyberlenss.vercel.app/)
[![Render Deployment](https://img.shields.io/badge/Backend-Render%20Live-46E3B7?logo=render&logoColor=white)](https://cyberlens-backend-qpcz.onrender.com/health)
[![API Docs](https://img.shields.io/badge/API-Swagger%20Docs-blue?logo=fastapi&logoColor=white)](https://cyberlens-backend-qpcz.onrender.com/docs)
[![Python](https://img.shields.io/badge/Python-3.11%2B-blue?logo=python&logoColor=white)](https://www.python.org/)
[![React](https://img.shields.io/badge/React-18.2-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **Live Application URL**: [https://cyberlenss.vercel.app/](https://cyberlenss.vercel.app/)  
> **Live API Backend URL**: [https://cyberlens-backend-qpcz.onrender.com/](https://cyberlens-backend-qpcz.onrender.com/)  
> **Interactive Swagger Documentation**: [https://cyberlens-backend-qpcz.onrender.com/docs](https://cyberlens-backend-qpcz.onrender.com/docs)  
> **Health Check**: [https://cyberlens-backend-qpcz.onrender.com/health](https://cyberlens-backend-qpcz.onrender.com/health)

CyberLens quantifies financial cyber risk in **₹ Expected Annual Loss (EAL)** and **95% Value at Risk (VaR)** using the Open FAIR standard and Monte Carlo simulation (NumPy/SciPy), replacing qualitative Low/Medium/High labels. It recommends a budget-constrained portfolio of security controls using Integer Linear Programming (PuLP ILP / Knapsack) that maximizes risk reduction per rupee (ROSI %), maps posture across 5 major compliance frameworks, provides a zero-hallucination read-only natural language decision support layer, attributes risk drivers via SHAP ML explainability, and enforces audit integrity through a SHA-256 tamper-evident hash chain ledger.

---

## 📋 Table of Contents

1. [Live Cloud Deployment (Production)](#-live-cloud-deployment-production)
2. [What is CyberLens?](#-what-is-cyberlens)
3. [Why CyberLens? (The Financial Cyber Risk Imperative)](#-why-cyberlens-the-financial-cyber-risk-imperative)
4. [Core Capabilities & System Architecture](#-core-capabilities--system-architecture)
5. [Cross-Platform Compatibility (macOS, Linux, Windows)](#-cross-platform-compatibility-macos-linux-windows)
6. [How to Use — Quickstart & End-to-End Demo Guide](#-how-to-use--quickstart--end-to-end-demo-guide)
7. [Exhaustive Repository Architecture & File Interconnection Map](#-exhaustive-repository-architecture--file-interconnection-map)
8. [Verification & Testing Commands](#-verification--testing-commands)
9. [License & Disclaimers](#-license--disclaimers)

---

## 🌐 Live Cloud Deployment (Production)

CyberLens is live and deployed in production across **Vercel** and **Render**:

| Tier | Platform | Live URL | Description |
| :--- | :--- | :--- | :--- |
| **Frontend** | **Vercel** | [https://cyberlenss.vercel.app/](https://cyberlenss.vercel.app/) | React 18 + Tailwind + Recharts + Vercel Speed Insights with responsive 6-screen UI |
| **Backend** | **Render** | [https://cyberlens-backend-qpcz.onrender.com/](https://cyberlens-backend-qpcz.onrender.com/) | FastAPI (Python 3.11) Open FAIR Monte Carlo simulation & PuLP ILP solver |
| **Database** | **Render PostgreSQL** | Managed Cloud DB | PostgreSQL storing assets, vulnerabilities, EPSS scores, MITRE ATT&CK, and audit logs |
| **API Docs** | **Swagger UI** | [https://cyberlens-backend-qpcz.onrender.com/docs](https://cyberlens-backend-qpcz.onrender.com/docs) | Interactive OpenAPI interactive testing interface |
| **Health Check** | **Render** | [https://cyberlens-backend-qpcz.onrender.com/health](https://cyberlens-backend-qpcz.onrender.com/health) | Live JSON health check verifying service & database connectivity |

---

## 🎯 What is CyberLens?

CyberLens is an enterprise-grade **Quantitative Cyber Risk Management & Budget Optimization Platform** designed for CISOs, CFOs, risk officers, and security analysts. 

Traditional cybersecurity tools present risk using qualitative red-yellow-green heatmaps or abstract severity scores (Low/Medium/High) that cannot be translated into financial figures. CyberLens solves this problem by using **Open FAIR (Factor Analysis of Information Risk)** and **Monte Carlo simulation** to compute concrete monetary exposure in Indian Rupees (₹), enabling data-driven security capital allocation.

### Core Capabilities
- **Telemetry Ingestion & Normalization**: Standardizes feeds from NVD/CVE, MITRE ATT&CK, SIEM, IAM, EDR, and CSPM into a unified SQL asset/vulnerability model. Automatically flags unrated assets as `HIGH` risk with a review requirement per PRD §6.1.
- **Open FAIR Monte Carlo Engine**: Vectorized NumPy/SciPy simulation ($N=10,000$ iterations) generating loss frequency and PERT loss magnitude distributions to output Org, Business Unit, and Asset-level $EAL$ and $95\% \text{ VaR}$.
- **PuLP ILP Investment Knapsack**: 0-1 Integer Linear Programming solver that selects the optimal subset of security controls under strict budget constraints to maximize Expected Loss Reduction ($\Delta EAL$) and Portfolio ROSI (Return on Security Investment %).
- **Multi-Framework Compliance Mapping**: Maps live telemetry and risk state against **ISO/IEC 27001:2022**, **NIST CSF 2.0**, **CIS Controls v8.1**, **RBI CSF 2023**, and **SEBI CSCRF 2023**, with versioned revision dates and CSV evidence export.
- **Read-Only AI Decision Support**: Natural language query engine over pre-computed risk snapshots that provides numeric, sourced answers without hallucinating monetary values (zero-hallucination requirement).
- **SHAP Risk-Driver Attribution**: ML explainability layer using `scikit-learn` and `SHAP` (`TreeExplainer`) attributing asset EAL to underlying risk drivers (criticality, threat frequency, EPSS vulnerability likelihood, susceptibility, exposure factor).
- **SHA-256 Tamper-Evident Hash Chain Ledger**: Lightweight append-only hash chain (`ledger_entries`) recording in-app risk computation and ingestion events to provide verifiable audit integrity without a blockchain dependency.
- **Board-Ready Executive PDF Reports**: Automated ReportLab PDF generator compiling board-ready executive summaries with locked economic disclaimers.

---

## 💡 Why CyberLens? (The Financial Cyber Risk Imperative)

### The Problem: Flaws in Qualitative Risk Heatmaps
Most organizations evaluate cyber risk using ordinal matrices (1-5 scales or Low/Medium/High labels):
- **Ambiguity**: "High Risk" means different things to IT operators and CFOs.
- **Inability to Justify Budget**: A security team asking for ₹1 Crore to fix a "Medium" risk cannot prove financial Return on Investment (ROI).
- **Math Failure**: Adding or averaging ordinal risk ranks ($3 + 4 = 7$) is mathematically invalid.

### The CyberLens Solution: Financial Risk Quantification & Optimization

CyberLens bridges the gap between cybersecurity engineering and corporate finance:

| Feature | Qualitative Heatmaps | CyberLens Quantitative Model |
| :--- | :--- | :--- |
| **Risk Metric** | Low / Medium / High Ranks | **₹ Expected Annual Loss (EAL)** & **95% Value at Risk (VaR)** |
| **Methodology** | Subjective Impression | **Open FAIR Standard + PERT Monte Carlo Simulation** |
| **Budget Selection** | Guesswork / Compliance Checklists | **PuLP 0-1 Knapsack ILP Optimization** (Max $\Delta EAL$) |
| **Metric for CFO** | "Risk Level Reduced" | **Return on Security Investment (ROSI %)** |
| **Explainability** | Manual Opinion | **SHAP ML Risk-Driver Attribution** |
| **Auditability** | Static Screenshots | **SHA-256 Tamper-Evident Hash Chain Ledger** |

#### Portfolio ROSI Formula (PRD FR-10/FR-11)
$$\text{ROSI} (\%) = \frac{\Delta EAL - \text{Total Control Cost}}{\text{Total Control Cost}} \times 100\%$$

---

## 💻 Cross-Platform Compatibility (macOS, Linux, Windows)

CyberLens is built with cross-platform portability as a core requirement. It runs seamlessly across:

### 1. macOS (Apple Silicon M1/M2/M3/M4 & Intel)
- Fully compatible via **Docker Desktop for Mac** (ARM64 & x86_64 container builds).
- Supports native execution using **Homebrew** Python 3.11+ and Node.js v20+.

### 2. Linux (Ubuntu, Debian, RHEL, Fedora, Arch)
- Fully compatible with **Docker Compose**, native systemd services, or containerized K8s pods.
- Includes single-command Makefile integration (`make test`).

### 3. Windows (Windows 10 / 11 / Server)
- Supports **Docker Desktop for Windows** (WSL2 backend).
- Supports native PowerShell local execution (`python backend/main.py` + `npm run dev`).

---

## 🚀 How to Use — Quickstart & End-to-End Demo Guide

### Method 1: Launch Stack with Docker Compose (Recommended)

From the repository root directory, run:

```bash
docker compose up --build
```

This starts:
- **PostgreSQL Database** on `localhost:5432` (`cyberlens_db`)
- **FastAPI Backend Services** on `http://localhost:8000` (API Docs: `http://localhost:8000/docs`)
- **React Executive Dashboard** on `http://localhost:3000`

---

### Method 2: Native Local Execution

#### Backend Setup
```bash
# 1. Navigate to backend
cd backend

# 2. Install dependencies
pip install -r requirements.txt

# 3. Ingest synthetic telemetry & run baseline risk simulation
python ingest.py

# 4. Start FastAPI server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### Frontend Setup
```bash
# 1. Navigate to frontend
cd frontend

# 2. Install dependencies
npm install

# 3. Start Vite dev server
npm run dev
```
Open `http://localhost:3000` in your web browser.

---

### Step-by-Step Interactive Demo Walkthrough (Empty DB → Full Executive Dashboard)

1. **Step 1: Inspect Initial Empty State**
   - Open `http://localhost:3000`. Observe the initial **Empty State** dashboard indicating readiness for simulation.
2. **Step 2: Trigger Telemetry Ingestion**
   - Click **"Telemetry Feeds"** under Technical Drill-down or call `POST /api/v1/ingestion/trigger`.
   - Ingests SIEM, IAM, EDR, CSPM feeds and NVD CVE catalog.
   - *PRD §6.1 Verification*: Assets missing criticality ratings (e.g. `legacy-report-server`) are flagged with a conservative `HIGH` risk default and marked for review.
3. **Step 3: Execute Open FAIR Monte Carlo Risk Quantification**
   - Click **"Run Risk Simulation"** on the Executive View top header.
   - Runs $N=10,000$ Monte Carlo iterations. Populates EAL (₹), 95% VaR (₹), timestamp, and confidence flags (`HIGH` or `REDUCED_CONFIDENCE` if telemetry $>48$ hrs old).
4. **Step 4: Explore PuLP ILP Investment Optimization**
   - Navigate to **Technical Drill-down** → **ILP Control Knapsack**.
   - Adjust the budget slider (e.g. ₹1 Crore). View selected controls, total EAL reduction ($\Delta EAL$), and portfolio ROSI %.
5. **Step 5: Review 5-Framework Compliance Posture**
   - Navigate to **Compliance Mapping**. Inspect versioned coverage across ISO 27001:2022, NIST CSF 2.0, CIS Controls v8.1, RBI CSF 2023, and SEBI CSCRF 2023.
   - Click **"Export CSV Evidence"** to download raw compliance data.
6. **Step 6: Execute Zero-Hallucination Read-Only NL Queries & Simulations**
   - Call `POST /api/v1/query/` with prompt *"What is our highest financial cyber risk today?"*.
   - Call `POST /api/v1/query/simulate/mfa-rollout` to calculate before/after EAL deltas without mutating stored database records.
7. **Step 7: Download Board-Ready PDF Report**
   - Click **"Download Board Report (PDF)"** on the Executive View to generate a ReportLab PDF summary (`GET /api/v1/report/export/pdf`).
8. **Step 8: Verify SHA-256 Hash Chain Audit Ledger**
   - Click **"Verify Audit Ledger"** in the navigation header to inspect the append-only SHA-256 hash chain (`GET /api/v1/ledger/verify`) validating tamper evidence.

---

## 🗺️ Exhaustive Repository Architecture & File Interconnection Map

The table below documents **every file and directory in the repository**, explaining its exact purpose, technical responsibility, and how it links to other components in the system:

| File / Directory Path | Purpose & Responsibility | Key Dependencies & Interconnections |
| :--- | :--- | :--- |
| **`AGENTS.md`** | Core agent rules, tech stack constraints, Addendum v2 guidelines, and verification commands. | Read by AI coding assistants & developer tools to enforce architecture rules. |
| **`Makefile`** | Single-command build and test harness (`make test`). | Executes `pytest` for backend and `npm run test; npm run build` for frontend. |
| **`docker-compose.yml`** | Multi-container orchestration for PostgreSQL, FastAPI backend, and Nginx React frontend. | Connects `backend/Dockerfile` and `frontend/Dockerfile` on internal bridge network. |
| **`pytest.ini`** | Root configuration file for backend test discovery and warning filters. | Used by `pytest` when running unit & integration tests from repository root. |
| **`README.md`** | Master documentation, architectural map, cross-platform guide, and demo walkthrough. | Links to all backend routes, models, schemas, and frontend UI components. |
| **`PROMPTS-antigravity.md`** | Antigravity AI pair programming prompt history and session log. | System tracking document for development iterations. |
| `backend/Dockerfile` | Docker container build recipe for Python 3.11 FastAPI backend service. | Installs `requirements.txt`, copies backend code, exposes port 8000. |
| `backend/requirements.txt` | Primary Python dependencies (`fastapi`, `pydantic`, `sqlalchemy`, `numpy`, `scipy`, `pulp`, `scikit-learn`, `shap`, `reportlab`). | Installed by `pip` during backend setup and container build. |
| `backend/requirements-dev.txt` | Development and testing Python packages (`pytest`, `httpx`). | Used for running automated tests. |
| `backend/ingest.py` | Standalone CLI script to trigger ingestion pipeline and seed DB from local fixtures. | Imports `app.database` and `app.ingestion.pipeline.run_ingestion_pipeline`. |
| `backend/pytest.ini` | Subdirectory pytest configuration. | Used when executing `pytest` inside the `backend/` directory. |
| `backend/app/main.py` | FastAPI application entry point, CORS middleware, router registration, and `/health` route. | Registers routers from `app.routers.*` (`ingestion`, `risk`, `optimization`, `compliance`, `query`, `ledger`, `report`, `demo`). |
| `backend/app/config.py` | Central application configuration using Pydantic Settings (DB URLs, CORS origins). | Read by `app.database` and domain modules for environment configuration. |
| `backend/app/database.py` | SQLAlchemy database engine, session local provider, and declarative `Base` model. | Provides `get_db` dependency injection for FastAPI routers and database models. |
| `backend/app/models/asset.py` | SQLAlchemy ORM model for monitored enterprise assets (`assets` table). | Linked to `vulnerabilities` (1-to-many) and referenced in `RiskSnapshot`. |
| `backend/app/models/vulnerability.py` | SQLAlchemy ORM model for security vulnerabilities (`vulnerabilities` table). | Belongs to `Asset` via `affected_asset_id` foreign key. |
| `backend/app/models/control.py` | SQLAlchemy ORM model for security controls (`controls` table). | Consumed by PuLP ILP solver in `app.optimization.ilp_solver`. |
| `backend/app/models/identity.py` | SQLAlchemy ORM model for user identities and privilege states (`identities` table). | Tracks MFA status, roles, and privilege flags for IAM risk calculations. |
| `backend/app/models/ingestion_log.py` | SQLAlchemy ORM model for ingestion audit logs (`ingestion_logs` table). | Records source name, status (`SUCCESS`/`FAILURE`), records processed, and timestamp. |
| `backend/app/models/risk_snapshot.py` | SQLAlchemy ORM model for pre-computed risk snapshots (`risk_snapshots` table). | Stores historical EAL ₹, 95% VaR ₹, ROSI %, confidence flags, and asset breakdowns. |
| `backend/app/models/ledger_entry.py` | SQLAlchemy ORM model for tamper-evident hash chain (`ledger_entries` table). | Stores `payload_hash`, `previous_hash`, and `block_hash` for immutable auditing. |
| `backend/app/schemas/asset.py` | Pydantic validation schemas (`AssetCreate`, `AssetResponse`). | Enforces PRD §6.1 missing-criticality default-to-`HIGH` logic during normalization. |
| `backend/app/schemas/vulnerability.py` | Pydantic validation schemas (`VulnerabilityCreate`, `VulnerabilityResponse`). | Validates CVSS scores, EPSS scores, and CVE identifiers. |
| `backend/app/schemas/control.py` | Pydantic validation schemas (`ControlCreate`, `ControlResponse`). | Validates control cost in ₹, efficacy (0-1), and MITRE technique IDs. |
| `backend/app/schemas/identity.py` | Pydantic validation schemas (`IdentityCreate`, `IdentityResponse`). | Validates IAM user attributes and privilege settings. |
| `backend/app/ingestion/normalizer.py` | Input normalizer transforming SIEM, IAM, EDR, CSPM, and NVD feeds into schemas. | Handles malformed telemetry gracefully with fallback defaults. |
| `backend/app/ingestion/nvd_connector.py` | Connector fetching live NVD CVE REST API or loading local `nvd_sample.json`. | Converts raw NVD JSON items into normalized vulnerability schemas. |
| `backend/app/ingestion/synthetic_connector.py` | Connector parsing bundled synthetic SIEM/IAM/EDR/CSPM dataset (`synthetic_telemetry.json`). | Produces structured record lists for pipeline ingestion. |
| `backend/app/ingestion/pipeline.py` | Master ingestion orchestrator executing DB writes and logging ingestion status. | Called by `ingest.py` CLI and `POST /api/v1/ingestion/trigger` router. |
| `backend/app/ingestion/cli.py` | Command-line helper script for manual ingestion runs. | Provides CLI interface for `run_ingestion_pipeline`. |
| `backend/app/fixtures/nvd_sample.json` | Local sample NVD CVE JSON dataset. | Serves as offline fallback fixture when NVD API is unreachable. |
| `backend/app/fixtures/synthetic_telemetry.json` | Realistic synthetic SIEM/IAM/EDR/CSPM telemetry dataset with D3FEND & CPE metadata. | Primary MVP dataset ingested into PostgreSQL database. |
| `backend/app/risk/fair_engine.py` | Open FAIR Monte Carlo simulation engine ($N=10,000$ iterations) using NumPy/SciPy. | Computes EAL ₹, 95% VaR ₹, asset risk breakdown, and PRD FR-5 stale telemetry flags. |
| `backend/app/risk/driver_attribution.py` | ML explainability module using `scikit-learn` GradientBoosting and `SHAP`. | Computes per-asset risk driver attributions without mutating financial figures. |
| `backend/app/optimization/ilp_solver.py` | 0-1 Knapsack Integer Linear Programming solver built with `PuLP`. | Solves $\max \sum \Delta EAL_i$ subject to $\sum \text{Cost}_i \le B$; calculates ROSI %. |
| `backend/app/compliance/frameworks.py` | Framework registry for ISO 27001, NIST CSF 2.0, CIS v8.1, RBI CSF, and SEBI CSCRF. | Defines versioned requirement rules and revision dates (PRD FR-15). |
| `backend/app/compliance/evaluator.py` | Evaluator computing requirement coverage %, control gaps, and CSV evidence export. | Analyzes ingested controls/assets against framework requirement registry. |
| `backend/app/query/ai_decision_support.py` | Read-only NL query engine, mitigation ranker, and before/after scenario simulator. | Summarizes pre-computed `RiskSnapshot` data; enforces zero-hallucination rule. |
| `backend/app/ledger/chain.py` | SHA-256 hash-chain engine recording events and verifying ledger integrity. | Computes $H_n = \text{SHA256}(seq + payload\_hash + previous\_hash)$. |
| `backend/app/report/pdf_report.py` | Executive PDF report generator using `ReportLab`. | Compiles board summaries into exportable PDF files (`GET /api/v1/report/export/pdf`). |
| `backend/app/routers/ingestion.py` | FastAPI router for `/api/v1/ingestion` (`/trigger`, `/status`). | Exposes endpoints to run telemetry ingestion and check pipeline status. |
| `backend/app/routers/risk.py` | FastAPI router for `/api/v1/risk` (`/recompute`, `/summary`, `/drivers`). | Exposes endpoints for Monte Carlo simulation, risk summaries, and SHAP drivers. |
| `backend/app/routers/optimization.py` | FastAPI router for `/api/v1/optimization` (`/recommend`, `/efficient-frontier`). | Exposes PuLP ILP knapsack solver and Efficient Frontier curve endpoint (FR-12). |
| `backend/app/routers/compliance.py` | FastAPI router for `/api/v1/compliance` (`/overview`, `/export/{framework}`). | Exposes multi-framework compliance posture summaries and CSV evidence downloads. |
| `backend/app/routers/query.py` | FastAPI router for `/api/v1/query` (`/`, `/simulate`, `/recommendations`, `/admin/update-connector`). | Exposes NL queries, scenario simulations, and enforces Auditor RBAC restriction (FR-16). |
| `backend/app/routers/ledger.py` | FastAPI router for `/api/v1/ledger` (`/status`, `/verify`). | Exposes SHA-256 audit hash-chain status and verification checks. |
| `backend/app/routers/report.py` | FastAPI router for `/api/v1/report` (`/summary`, `/export/pdf`). | Exposes executive board summary data and PDF downloads. |
| `backend/app/routers/demo.py` | FastAPI router for `/api/v1/demo` (`/seed`, `/reset`). | Provides single-click demo initialization for executive presentations. |
| `backend/tests/conftest.py` | Pytest fixtures establishing SQLite in-memory DB (`StaticPool`) and FastAPI TestClient. | Ensures clean, isolated database state across test runs. |
| `backend/tests/test_health.py` | Unit tests for `GET /health` endpoint. | Verifies service health status and API version response. |
| `backend/tests/test_ingestion.py` | Unit tests for ingestion connectors, normalization, and PRD §6.1 missing-criticality logic. | Verifies telemetry parsing and default-to-`HIGH` risk behavior. |
| `backend/tests/test_risk_engine.py` | Unit tests for FAIR Monte Carlo engine, asset criticality weighting, and stale telemetry flags. | Verifies EAL/VaR calculations and PRD FR-5 confidence flagging. |
| `backend/tests/test_optimization.py` | Unit tests for PuLP ILP knapsack budget invariant ($\sum \text{Cost}_i \le B$) and ROSI formula. | Verifies solver optimal selection and ROSI calculation. |
| `backend/tests/test_compliance.py` | Unit tests for 5-framework compliance evaluator and CSV evidence export. | Verifies coverage calculation and CSV formatting. |
| `backend/tests/test_routers.py` | Integration tests for all domain FastAPI endpoints. | Verifies router status codes, response schemas, and error handling. |
| `backend/tests/test_ai_decision_support.py` | Unit tests for zero-hallucination numeric accuracy, non-mutating simulation, and Auditor RBAC. | Verifies query accuracy, simulation isolation, and HTTP 403 Forbidden responses. |
| `backend/tests/test_addendum_features.py` | Unit tests for SHAP driver attribution, SHA-256 hash-chain verification, PDF export, and demo seed. | Verifies Addendum v2 features. |
| `frontend/src/apiConfig.js` | Centralized API client base URL resolver supporting `VITE_API_URL` and relative paths. | Connects frontend to Render backend or local Vite proxy. |
| `frontend/src/components/Sidebar.jsx` | Persistent left navigation sidebar across all 6 core modules with engine status indicators. | Implements Stitch near-black theme navigation. |
| `frontend/src/components/TopHeader.jsx` | Top application header with simulation trigger, ingestion trigger, API status, and CISO profile. | Provides global quick action CTAs. |
| `frontend/src/components/ExecutiveView.jsx` | Executive Dashboard component featuring 4 primary KPI cards, Recharts charts, and state banners. | Displays Enterprise Risk Index, EAL ₹, 95% VaR ₹, ROSI %, Risk Trend, and Top Contributors. |
| `frontend/src/components/screens/RiskDriversScreen.jsx` | Searchable asset inventory table and SHAP waterfall attribution panel with 3D topology toggle. | Explains risk drivers (threat frequency, EPSS, criticality). |
| `frontend/src/components/screens/OptimizationScreen.jsx` | Interactive capital budget slider, funded/unfunded control cards, and Efficient Frontier curve. | Visualizes PuLP knapsack control allocation and ROSI %. |
| `frontend/src/components/screens/ComplianceScreen.jsx` | 5 framework compliance cards with circular SVG progress rings and CSV evidence export table. | Tracks ISO 27001, NIST CSF 2.0, CIS, RBI, and SEBI CSCRF. |
| `frontend/src/components/screens/AuditLedgerScreen.jsx` | SHA-256 cryptographic chain integrity banner and vertical linked block timeline. | Provides audit integrity verification without blockchain overhead. |
| `frontend/src/components/screens/AIDecisionSupportScreen.jsx` | Zero-hallucination read-only natural language query chat and What-If scenario simulator. | Strictly grounded query engine over pre-computed distributions. |
| `frontend/src/components/TechnicalDrilldown.jsx` | Technical Drill-Down component supporting 2-level asset drilldown and FAIR parameters. | Analyst-oriented view providing deep technical asset/vulnerability exploration. |
| `frontend/vercel.json` | Vercel configuration for SPA client routing and rewrites. | Routes all browser requests to `index.html`. |
| `render.yaml` | Render Blueprint Infrastructure as Code defining FastAPI service and PostgreSQL database. | Automatically provisions cloud services on Render. |
| `vercel.json` | Root Vercel monorepo routing configuration. | Builds `./frontend` directly from GitHub repository. |

---

## 🧪 Verification & Testing Commands

To verify the system end-to-end, execute the following commands:

### One-Command Test Gate
If `make` is installed on your environment (Linux/macOS):
```bash
make test
```

### Manual Test Execution (Cross-Platform)

#### 1. Backend Test Suite (`pytest`)
From the repository root or `backend/` directory:
```bash
pytest
```
*Expected Output:* **50 passed** in ~5.2s.

#### 2. Frontend Test Suite (`vitest`) & Production Build
From the `frontend/` directory:
```bash
cd frontend
npm run test
npm run build
```
*Expected Output:* **6 passed** in Vitest; Vite build completes cleanly in ~5.8s with zero errors.

---

## 📄 License & Disclaimers

### Prototype Scope Disclaimer
CyberLens is developed for hackathon demonstration purposes using synthetic and public telemetry data (NVD/CVE feeds, MITRE ATT&CK, sample SIEM/IAM/EDR/CSPM telemetry). Automated remediation execution, cyber-insurance underwriting, and live production connectors are explicitly out of scope per PRD §7.2.

### Economic Scenario Disclaimer
All Risk Reduction (EAL Reduction) and Return on Security Investment (ROSI %) figures produced by the PuLP ILP Optimizer represent model scenario estimates based on input loss distributions and efficacy parameters, not guaranteed financial returns.
