# CyberLens — Quantitative Cyber Risk Quantification & Budget Optimizer

CyberLens quantifies financial cyber risk in **₹ Expected Annual Loss (EAL)** and **95% Value at Risk (VaR)** using the Open FAIR standard and Monte Carlo simulation (NumPy/SciPy), replacing qualitative Low/Medium/High labels. It recommends a budget-constrained portfolio of security controls using Integer Linear Programming (PuLP ILP / Knapsack) that maximizes risk reduction per rupee (ROSI %), maps posture across 5 major compliance frameworks, and provides a zero-hallucination read-only natural language decision support layer.

---

## Tech Stack & Architecture

- **Backend:** FastAPI (Python 3.11+)
- **Database:** PostgreSQL (with SQLAlchemy ORM)
- **Risk Engine:** NumPy & SciPy (Open FAIR Model + Monte Carlo Simulation)
- **Optimization Engine:** PuLP (0-1 Knapsack / ILP Solver)
- **Frontend:** React + Tailwind CSS + Recharts + Lucide Icons + Vitest
- **Containerization:** Docker & Docker Compose

---

## Quickstart — Running the Demo End-to-End

### Prerequisites
- Docker & Docker Compose (or local Python 3.11+ and Node.js v20+)

### 1. Launch Full Stack with Docker Compose
From the repository root directory, execute:

```bash
docker compose up --build
```

This starts:
- **PostgreSQL Database** on `localhost:5432` (`cyberlens_db`)
- **FastAPI Backend Services** on `http://localhost:8000` (API Docs: `http://localhost:8000/docs`)
- **React Executive Dashboard** on `http://localhost:3000`

---

## Step-by-Step Demo Guide (Empty DB → Populated Dashboard)

### Step 1: Initial Empty State Inspection
1. Open `http://localhost:3000` in your web browser.
2. Observe the initial **Empty State** dashboard with system readiness indicators.

### Step 2: Ingest Telemetry Feeds
Trigger full ingestion of synthetic SIEM, IAM, EDR, CSPM feeds and the NVD CVE vulnerability catalog:

- **Via UI**: Navigate to **Technical Drill-Down** → **Telemetry Feeds**
- **Via API CLI**:
  ```bash
  curl -X POST http://localhost:8000/api/v1/ingestion/trigger
  ```
  *(Or execute `python backend/ingest.py` locally)*

> **PRD §6.1 Edge Case Verification:** Any asset ingested with a missing criticality rating (e.g., `legacy-report-server`) is assigned a conservative default of **`HIGH` risk** and flagged with `flagged_for_review = True`.

### Step 3: Run FAIR Monte Carlo Risk Quantification
Compute financial risk metrics ($EAL$ and $95\% \text{ VaR}$ in ₹) across Org, Business Unit, and Asset levels:

- **Via UI**: Click **"Run Risk Simulation"** on the top header of the Executive Dashboard.
- **Via API**:
  ```bash
  curl -X POST "http://localhost:8000/api/v1/risk/recompute?iterations=10000"
  ```
- **Result**: Executive cards populate with EAL, 95% VaR, ROSI %, timestamp, and confidence badges (`HIGH` or `REDUCED_CONFIDENCE` when telemetry is $>48$ hrs old).

### Step 4: PuLP ILP Investment Optimization
Select the optimal control portfolio under budget constraints (e.g., ₹1 Crore budget):

- **Via UI**: Navigate to **Technical Drill-Down** → **ILP Control Knapsack**, adjust the budget slider.
- **Via API**:
  ```bash
  curl -X POST http://localhost:8000/api/v1/optimization/recommend \
    -H "Content-Type: application/json" \
    -d '{"budget_inr": 10000000.0}'
  ```

### Step 5: Multi-Framework Compliance Posture & Evidence Export
View versioned coverage reports for:
1. **ISO/IEC 27001:2022** (Revision: `2022-10-25`)
2. **NIST CSF 2.0** (Revision: `2024-02-26`)
3. **CIS Controls v8.1** (Revision: `2024-05-15`)
4. **RBI CSF 2023** (Revision: `2023-11-07`)
5. **SEBI CSCRF 2023** (Revision: `2023-08-20`)

Export CSV evidence via UI or endpoint: `http://localhost:8000/api/v1/compliance/export/iso27001?format=csv`.

### Step 6: Zero-Hallucination Read-Only NL Queries & Simulations
Query the pre-computed risk model:

```bash
curl -X POST http://localhost:8000/api/v1/query/ \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What is our highest financial cyber risk today?", "role": "AUDITOR"}'
```

Run a before/after scenario simulation (without mutating stored data):
```bash
curl -X POST http://localhost:8000/api/v1/query/simulate/mfa-rollout \
  -H "Content-Type: application/json" \
  -d '{"scenario": "mfa_rollout", "role": "AUDITOR"}'
```

---

## Verification & Testing Commands

Run full test suites locally:

### Backend Test Suite (`pytest`)
```bash
pytest
```

### Frontend Test Suite (`vitest` & production build)
```bash
cd frontend
npm run test
npm run build
```
