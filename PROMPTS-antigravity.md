# CyberLens — Antigravity CLI Build Prompts

Read `AGENTS.md` first (place it at the workspace root — Antigravity CLI reads it
automatically on startup). Run these prompts in order for milestones 0–2, since each
depends on the previous milestone's schema/API. Milestones 3 and 4 contain genuinely
independent tracks — use `/agent` background dispatch for those pairs so they run in
parallel instead of sequentially.

Default permission mode is `request-review` (prompts before writes/shell/network) — none of
these milestones involve destructive actions or paid APIs, so you can click through review
prompts normally.

---

## Milestone 0 — Scaffold

```
Scaffold the CyberLens project — per AGENTS.md.

Goal: Set up a FastAPI backend and a React + Tailwind frontend in a single repo, with
PostgreSQL wired up via docker-compose, empty routers for ingestion/risk/optimization/
compliance/query, and a placeholder dashboard shell (executive view + technical drill-down
view, both empty states).

Done when: `docker compose up` starts backend + db + frontend, `GET /health` returns 200,
the frontend loads with an empty-state dashboard, and `pytest` / `npm run build` both pass
with no tests yet failing.
```

---

## Milestone 1 — Core data model & ingestion (synthetic telemetry)

```
Build the CyberLens ingestion layer and unified data model — per AGENTS.md.

Goal: Define the unified schema (assets, vulnerabilities, controls, identities,
criticality) in PostgreSQL, and build ingestion connectors for: (1) live NVD/CVE feed,
(2) a bundled synthetic SIEM/IAM/EDR/CSPM dataset (generate a realistic sample fixture —
no live connector). Each ingested record gets normalized into the unified model per
PRD FR-1. Flag any asset with no criticality rating as high-risk-by-default and mark it
for review, per PRD §6.1 edge case.

Done when: running the ingestion command populates the DB from the NVD feed + synthetic
fixtures, ingestion failures are logged with source/timestamp/reason, and `pytest` covers
at least: normalization of one record per source type, and the missing-criticality
default-to-conservative behavior.
```

---

## Milestone 2 — Risk Quantification Engine (FAIR + Monte Carlo)

```
Build the CyberLens Risk Quantification Engine — per AGENTS.md.

Goal: Implement the Open FAIR model with Monte Carlo simulation (NumPy/SciPy) to compute
Expected Annual Loss (EAL) and Value at Risk (VaR) at org, business-unit, and asset level,
per PRD FR-2/FR-3/FR-4. Every computed figure must include a `computed_at` timestamp and a
`confidence` indicator; mark scores "reduced confidence" when a source hasn't reported in
>2x its expected refresh interval (FR-5). Two assets with identical vulnerabilities but
different criticality must produce different risk contribution scores, traceable in a
drill-down response.

Done when: `POST /risk/recompute` returns EAL/VaR at all three levels with confidence
flags, `pytest` verifies the criticality-weighting behavior and the reduced-confidence
flagging, and computation on the synthetic dataset completes in well under 15 minutes
(should be seconds at this data volume).
```

---

## Milestone 3 — Parallel track: Optimization module + Compliance mapping

These two are independent of each other (different code paths, different data) — dispatch
as background subagents rather than running sequentially.

```
/agent optimization "Build the CyberLens Investment Optimization Module — per AGENTS.md. Goal: implement a PuLP-based ILP/knapsack solver that, given a budget constraint and the current risk model, returns a ranked control set whose total cost is <= budget, with projected EAL reduction and ROSI (%) per initiative using a documented formula (PRD FR-10/FR-11). Also expose an investment-vs-risk-reduction curve endpoint for a given budget (FR-12). Done when: POST /optimization/recommend returns a valid control set for a sample ₹1 crore budget scenario, pytest covers the budget-constraint invariant (total cost never exceeds budget) and the ROSI formula, and the curve endpoint responds within 5 seconds."

/agent compliance "Build the CyberLens Compliance Mapping module — per AGENTS.md. Goal: map computed risk/control data to ISO/IEC 27001, NIST CSF, CIS Controls, RBI CSF, and SEBI CSCRF per PRD FR-15, with each mapping versioned to a framework revision date. Produce a per-framework coverage report (mapped controls, gaps, last-updated) exportable as JSON/CSV evidence. Done when: GET /compliance/coverage/{framework} returns a coverage report for all five frameworks against the synthetic dataset, and pytest verifies that a mapping is tagged with the correct framework version."
```

---

## Milestone 4 — Parallel track: AI decision support (NL query + recommendations) + Dashboards

These share the risk-engine API but touch disjoint code (backend NL/recommendation logic
vs. frontend dashboard) — dispatch as background subagents.

```
/agent ai-decision-support "Build the CyberLens AI Decision Support layer — per AGENTS.md. Goal: (1) generate prioritized, quantified mitigation recommendations with estimated EAL reduction and effort tag (FR-6); (2) implement a read-only natural-language query interface over the risk model that always returns a sourced, numeric answer referencing the underlying risk driver (FR-7) — the LLM must summarize pre-computed values only, never invent or adjust a monetary figure; (3) implement scenario simulation for predefined control changes (e.g. MFA rollout, patch delay) that computes a before/after EAL comparison without mutating live data (FR-8), and enforce that a read-only/auditor role can run simulations but not change data sources, budgets, or connector config (FR-16). Done when: POST /query answers 'What is our highest financial cyber risk today?' with a sourced numeric answer in under 5 seconds, POST /simulate/mfa-rollout returns a before/after EAL delta without touching stored data, and pytest verifies the auditor-role restriction and that the query layer never fabricates a number not present in the risk model."

/agent dashboards "Build the CyberLens dashboards — per AGENTS.md. Goal: executive dashboard with Enterprise Risk Score, Financial Exposure, Risk Trend, Top Risk Contributors, and Risk Reduction Opportunities (FR-13), styled as a finance/BI tool (currency-first, plain language, per PRD §10) using React + Tailwind + Recharts; technical drill-down view supporting at least 2 levels of drill-down to a specific asset/control (FR-14), styled denser/analyst-oriented. Explicitly design empty, loading/reduced-confidence, error, and permission-denied states (PRD §10). Done when: all five executive widgets load within 3 seconds against the synthetic dataset, drill-down navigation reaches an individual asset without leaving the app, and npm run test covers rendering of the reduced-confidence and permission-denied states."
```

If either milestone 4 prompt touches a mockup or "should look like X" reference, paste the
screenshot directly into the prompt panel with `ctrl+v` before sending — Antigravity CLI
accepts pasted images for visual-fidelity checks.

---

## Milestone 5 — Polish

```
Polish CyberLens for demo — per AGENTS.md.

Goal: add error/edge-case handling across all endpoints (offline/malformed source per
PRD §6.1), tie together the empty/loading/error/permission-denied states in the frontend,
and add a short README describing how to run the demo end to end on the synthetic dataset.

Done when: `pytest` and `npm run test` both pass with no regressions, `npm run build`
succeeds, and a fresh `docker compose up` followed by the README's steps produces a working
demo from empty database to a populated executive dashboard.
```
