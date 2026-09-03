import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_peer_benchmarking_endpoint():
    response = client.get("/api/v1/risk/benchmarking?industry=BFSI")
    assert response.status_code == 200
    data = response.json()
    assert data["industry"] == "BFSI"
    assert "percentile_rank" in data
    assert "risk_posture" in data

def test_insurance_stub_endpoint():
    response = client.get("/api/v1/risk/insurance-stub")
    assert response.status_code == 200
    data = response.json()
    assert "indicative_annual_premium_min_inr" in data
    assert "indicative_annual_premium_max_inr" in data
    assert "disclaimer" in data

def test_investment_curve_endpoint():
    response = client.get("/api/v1/optimization/investment-curve?max_budget=20000000&steps=5")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) == 5
    assert "budget_inr" in data[0]
    assert "total_eal_reduction_inr" in data[0]

def test_multi_budget_compare_endpoint():
    response = client.post("/api/v1/optimization/multi-budget-compare", json={"budgets": [5000000.0, 10000000.0]})
    assert response.status_code == 200
    data = response.json()
    assert "scenarios" in data
    assert len(data["scenarios"]) == 2

def test_export_csv_endpoint():
    response = client.get("/api/v1/optimization/export/csv?budget=10000000")
    assert response.status_code == 200
    assert "text/csv" in response.headers["content-type"]
    assert "Control ID" in response.text

def test_export_jira_endpoint():
    response = client.get("/api/v1/optimization/export/jira?budget=10000000")
    assert response.status_code == 200
    data = response.json()
    assert data["project_key"] == "CYBER"
    assert "issues" in data

def test_ledger_verify_integrity_endpoint():
    response = client.get("/api/v1/ledger/verify-integrity")
    assert response.status_code == 200
    data = response.json()
    assert "chain_valid" in data
    assert "integrity" in data
