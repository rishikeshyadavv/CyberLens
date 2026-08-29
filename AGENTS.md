# CyberLens — Agent Rules (AGENTS.md)

## Project goal

CyberLens quantifies cyber risk in ₹ (Expected Annual Loss / Value at Risk) instead of
Low/Medium/High labels, and recommends a budget-constrained set of security controls that
maximizes risk reduction per rupee. This build targets the **hackathon prototype scope**:
synthetic/public telemetry (NVD/CVE, MITRE ATT&CK, sample SIEM/IAM/EDR/CSPM data) feeding a
FAIR + Monte Carlo risk engine, an ILP/knapsack optimizer, and a dashboard — not a
production multi-tenant SaaS. Live customer connectors, SOC 2 certification, and automated
remediation are explicitly out of scope (see PRD §7.2).

## Tech stack (do not substitute without asking)

- **Backend:** FastAPI (Python 3.11+)
- **Database:** PostgreSQL
- **Risk engine:** NumPy / SciPy — Open FAIR model + Monte Carlo simulation for EAL/VaR
- **Optimization:** PuLP — ILP / knapsack for budget-constrained control selection
- **ML layer:** scikit-learn + SHAP (for risk-driver attribution / explainability)
- **Frontend:** React + Tailwind + Recharts
- **NL layer:** constrained LLM, **read-only, query-only** over pre-computed values —
  it must never invent or adjust monetary figures (zero-hallucination requirement, PRD §17
  open question resolved as: LLM summarizes, never computes)
- **Data sources (MVP):** NVD/CVE feed, MITRE ATT&CK, synthetic SIEM/IAM/EDR/CSPM telemetry
  (see PRD §7.1, §14 Dependency row on synthetic data)

## Conventions

- Backend: typed Python (pydantic models), one FastAPI router per domain
  (`ingestion`, `risk`, `optimization`, `compliance`, `query`).
- All computed risk figures (EAL, VaR, ROSI) must carry a `computed_at` timestamp and a
  `confidence` flag per PRD FR-2 / FR-5 — never render a number without them.
- Any AI/LLM-touching code path must be read-only against the risk model: it may summarize
  or explain existing numbers, but must never be the source of a financial figure.
- Frontend: executive dashboard views should read like a finance/BI tool (currency-first,
  plain language) per PRD §10; technical drill-down views may be denser (tables/filters).
- Tests: `pytest` for backend, `vitest` for frontend. Every milestone's "done when" includes
  running these — do not mark a milestone complete without a green run.

## Do-not-touch / non-goals for this build

- No live/production connector integrations to real customer SIEM/IAM/EDR/CSPM systems —
  synthetic or public data only.
- No automated remediation execution (auto-patch, auto-revoke access) — decision support only.
- No cyber-insurance underwriting integration.
- No blockchain/immutable ledger component unless explicitly requested later (PRD flags this
  as an open question, not committed scope).
- No multi-tenant auth/billing infrastructure — single-tenant demo is sufficient.

## Verification commands

- Backend: `pytest` (from repo root or `backend/`)
- Frontend: `npm run test` and `npm run build`
- Full stack smoke check: `docker compose up` then hit `GET /health`

## Source docs

- `CyberLens_PRD.pdf` — full product requirements (functional/non-functional requirements,
  RAID, open questions)
- SIH26105 pitch deck (Team Venture Guard) — solution architecture and tech-stack summary
