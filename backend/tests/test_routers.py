def test_ingestion_router(client):
    response = client.get("/api/v1/ingestion/status")
    assert response.status_code == 200
    assert response.json()["status"] == "idle"

def test_trigger_ingestion_router(client):
    response = client.post("/api/v1/ingestion/trigger")
    assert response.status_code == 200
    assert "summary" in response.json()

def test_risk_recompute_and_breakdown_router(client):
    # 1. Ingest telemetry
    client.post("/api/v1/ingestion/trigger")

    # 2. Trigger risk recompute
    response = client.post("/api/v1/risk/recompute?iterations=1000")
    assert response.status_code == 200
    data = response.json()
    assert "eal_inr" in data
    assert "var_95_inr" in data
    assert "computed_at" in data
    assert "confidence" in data
    assert len(data["business_units"]) > 0
    assert len(data["asset_breakdown"]) > 0

    # 3. Fetch summary
    summary_resp = client.get("/api/v1/risk/summary")
    assert summary_resp.status_code == 200
    assert summary_resp.json()["status"] == "computed"

    # 4. Fetch breakdown
    breakdown_resp = client.get("/api/v1/risk/breakdown")
    assert breakdown_resp.status_code == 200
    assert "asset_breakdown" in breakdown_resp.json()

def test_optimization_router(client):
    response = client.post("/api/v1/optimization/recommend", json={"budget_inr": 5000000.0})
    assert response.status_code == 200
    assert response.json()["budget_inr"] == 5000000.0
    assert response.json()["total_cost_inr"] <= 5000000.0

def test_compliance_router(client):
    response = client.get("/api/v1/compliance/overview")
    assert response.status_code == 200
    assert response.json()["status"] == "active"
    assert len(response.json()["frameworks"]) == 5

def test_query_router(client):
    response = client.post("/api/v1/query/", json={"prompt": "What is our EAL?"})
    assert response.status_code == 200
    assert response.json()["is_read_only"] is True
