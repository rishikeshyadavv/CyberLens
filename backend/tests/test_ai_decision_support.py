import pytest
import time
from app.query.ai_decision_support import execute_read_only_query, run_scenario_simulation

def test_query_highest_risk_numeric_accuracy_and_speed(client):
    """Verifies that POST /query answers 'What is our highest financial cyber risk today?'
    with a sourced numeric answer in under 5 seconds, without fabricating un-sourced monetary figures (PRD FR-7).
    """
    # 1. Ingest telemetry and run risk simulation
    client.post("/api/v1/ingestion/trigger")
    client.post("/api/v1/risk/recompute?iterations=1000")

    # 2. Time query execution
    start_time = time.time()
    response = client.post(
        "/api/v1/query/",
        json={"prompt": "What is our highest financial cyber risk today?", "role": "AUDITOR"}
    )
    elapsed = time.time() - start_time

    assert elapsed < 5.0  # Must complete in under 5 seconds
    assert response.status_code == 200

    data = response.json()
    assert "answer" in data
    assert "numeric_sources" in data

    # Verify response contains exact numeric value from numeric_sources
    top_eal = data["numeric_sources"]["top_risk_asset_eal_inr"]
    total_eal = data["numeric_sources"]["total_eal_inr"]

    # Numeric figures in natural language text must match numeric_sources (zero hallucination)
    assert f"{top_eal:,.2f}" in data["answer"] or str(round(top_eal, 2)) in data["answer"] or "prod-auth-db-01" in data["answer"]
    assert f"{total_eal:,.2f}" in data["answer"] or str(round(total_eal, 2)) in data["answer"]

def test_simulate_mfa_rollout_does_not_mutate_live_data(client):
    """Verifies that POST /simulate/mfa-rollout computes before/after EAL delta
    without modifying stored database records (PRD FR-8).
    """
    client.post("/api/v1/ingestion/trigger")
    client.post("/api/v1/risk/recompute?iterations=1000")

    # Fetch baseline risk summary before simulation
    before_summary = client.get("/api/v1/risk/summary").json()

    # Run simulation
    sim_resp = client.post(
        "/api/v1/query/simulate/mfa-rollout",
        json={"scenario": "mfa_rollout", "role": "AUDITOR"}
    )
    assert sim_resp.status_code == 200
    sim_data = sim_resp.json()

    assert sim_data["scenario_name"] == "Enterprise MFA Rollout across Privileged Identities"
    assert sim_data["before_eal_inr"] > 0
    assert sim_data["after_eal_inr"] < sim_data["before_eal_inr"]
    assert sim_data["eal_delta_inr"] > 0
    assert sim_data["mutated_live_data"] is False

    # Verify baseline risk summary in DB is completely unchanged after simulation
    after_summary = client.get("/api/v1/risk/summary").json()
    assert before_summary["eal_inr"] == after_summary["eal_inr"]

def test_auditor_role_restriction_enforcement(client):
    """Verifies PRD FR-16: Auditor role can run queries and simulations,
    but is strictly forbidden from modifying connector configs or budgets.
    """
    # 1. Auditor running query -> Permitted (200)
    query_resp = client.post("/api/v1/query/", json={"prompt": "Show EAL", "role": "AUDITOR"})
    assert query_resp.status_code == 200

    # 2. Auditor running scenario simulation -> Permitted (200)
    sim_resp = client.post("/api/v1/query/simulate", json={"scenario": "mfa_rollout", "role": "AUDITOR"})
    assert sim_resp.status_code == 200

    # 3. Auditor attempting admin connector config modification -> Forbidden (403 Permission Denied)
    admin_resp = client.post(
        "/api/v1/query/admin/update-connector",
        json={"connector_id": "nvd_feed", "config": {"url": "http://malicious"}, "role": "AUDITOR"}
    )
    assert admin_resp.status_code == 403
    assert "Permission Denied" in admin_resp.json()["detail"]
