import pytest
import time
from app.optimization.ilp_solver import PuLPOptimizationEngine, calculate_rosi

def test_pulp_budget_constraint_invariant():
    """Verifies that total selected control cost NEVER exceeds the budget constraint."""
    controls = [
        {"id": "c1", "name": "Control 1", "category": "IAM", "cost_inr": 5000000.0, "efficacy": 0.8},
        {"id": "c2", "name": "Control 2", "category": "EDR", "cost_inr": 4000000.0, "efficacy": 0.7},
        {"id": "c3", "name": "Control 3", "category": "PATCHING", "cost_inr": 3000000.0, "efficacy": 0.6},
        {"id": "c4", "name": "Control 4", "category": "CSPM", "cost_inr": 2000000.0, "efficacy": 0.5},
    ]

    engine = PuLPOptimizationEngine(baseline_eal_inr=10000000.0)

    # Test under various tight and loose budgets
    test_budgets = [1000000.0, 5000000.0, 7000000.0, 10000000.0, 15000000.0]

    for budget in test_budgets:
        res = engine.solve_knapsack(controls=controls, budget_inr=budget)
        assert res.total_cost_inr <= budget, f"Violation: Total cost {res.total_cost_inr} exceeded budget {budget}"

def test_rosi_formula():
    """Verifies the ROSI (%) formula: ((Risk Reduction - Cost) / Cost) * 100."""
    cost = 1000000.0
    risk_reduction = 2500000.0

    # Expected: ((2,500,000 - 1,000,000) / 1,000,000) * 100 = 150.0%
    expected_rosi = 150.0
    actual_rosi = calculate_rosi(eal_reduction_inr=risk_reduction, cost_inr=cost)
    assert actual_rosi == expected_rosi

    # Zero cost edge case
    assert calculate_rosi(100000.0, 0.0) == 0.0

def test_efficient_frontier_curve_speed_and_response():
    """Verifies that efficient frontier generation responds in under 5 seconds."""
    controls = [
        {"id": f"c{i}", "name": f"Control {i}", "category": "GENERAL", "cost_inr": i * 1000000.0, "efficacy": 0.5 + i*0.05}
        for i in range(1, 10)
    ]

    engine = PuLPOptimizationEngine(baseline_eal_inr=20000000.0)
    
    start_time = time.time()
    points = engine.generate_efficient_frontier(controls=controls, max_budget_inr=10000000.0, steps=10)
    elapsed = time.time() - start_time

    assert elapsed < 5.0  # Must be under 5 seconds
    assert len(points) == 10
    
    # Invariant check across curve points
    for pt in points:
        assert pt.total_cost_inr <= pt.budget_inr

def test_recommend_endpoint_crore_budget_scenario(client):
    """Verifies POST /api/v1/optimization/recommend for a ₹1 Crore budget scenario."""
    # First ingest synthetic telemetry
    client.post("/api/v1/ingestion/trigger")

    # Run recommendation for ₹1 Crore (10,000,000 INR)
    response = client.post(
        "/api/v1/optimization/recommend",
        json={"budget_inr": 10000000.0}
    )
    assert response.status_code == 200
    data = response.json()

    assert data["budget_inr"] == 10000000.0
    assert data["total_cost_inr"] <= 10000000.0
    assert data["selected_controls_count"] > 0
    assert "portfolio_rosi_percent" in data
    assert len(data["selected_controls"]) > 0
