import io
import csv
from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

from app.database import get_db
from app.models.control import Control
from app.models.risk_snapshot import RiskSnapshot
from app.optimization.ilp_solver import (
    PuLPOptimizationEngine,
    OptimizationRecommendationResult,
    EfficientFrontierPoint
)

router = APIRouter(prefix="/optimization", tags=["Optimization"])


class RecommendRequest(BaseModel):
    budget_inr: float = 10000000.0  # ₹1 Crore default scenario


class MultiBudgetRequest(BaseModel):
    budgets: List[float] = [5000000.0, 10000000.0, 20000000.0]


def _get_candidate_controls(db: Session) -> List[dict]:
    controls = db.query(Control).all()
    if controls:
        return [
            {
                "id": c.id,
                "name": c.name,
                "category": c.category,
                "cost_inr": c.cost_inr,
                "efficacy": c.efficacy,
                "status": c.status,
                "mitre_technique_ids": c.mitre_technique_ids or []
            }
            for c in controls
        ]
    
    return [
        {
            "id": "ctrl-1",
            "name": "Mandatory MFA Enforcement across Privileged Accounts",
            "category": "IAM",
            "cost_inr": 2500000.0,
            "efficacy": 0.85,
            "mitre_technique_ids": ["T1078", "T1556"]
        },
        {
            "id": "ctrl-2",
            "name": "Next-Gen EDR Endpoint Protection Agent Deployment",
            "category": "EDR",
            "cost_inr": 4500000.0,
            "efficacy": 0.90,
            "mitre_technique_ids": ["T1059", "T1068"]
        },
        {
            "id": "ctrl-3",
            "name": "Automated Vulnerability & Patch Management Pipeline",
            "category": "PATCHING",
            "cost_inr": 3000000.0,
            "efficacy": 0.80,
            "mitre_technique_ids": ["T1190"]
        },
        {
            "id": "ctrl-4",
            "name": "CSPM Auto-remediation & Cloud Guardrails",
            "category": "CSPM",
            "cost_inr": 2000000.0,
            "efficacy": 0.75,
            "mitre_technique_ids": ["T1530", "T1562"]
        },
        {
            "id": "ctrl-5",
            "name": "Database Activity Monitoring (DAM) & Encryption at Rest",
            "category": "DATABASE",
            "cost_inr": 3500000.0,
            "efficacy": 0.88,
            "mitre_technique_ids": ["T1005", "T1486"]
        }
    ]


def _get_baseline_eal(db: Session) -> float:
    latest_risk = db.query(RiskSnapshot).order_by(RiskSnapshot.computed_at.desc()).first()
    if latest_risk and latest_risk.eal_inr > 0:
        return latest_risk.eal_inr
    return 15000000.0  # ₹1.5 Crore baseline default for optimization


@router.post("/recommend", response_model=OptimizationRecommendationResult)
def recommend_controls_post(req: RecommendRequest, db: Session = Depends(get_db)):
    """Recommends budget-constrained security controls maximizing risk reduction via PuLP ILP knapsack."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)
    return engine.solve_knapsack(controls=controls, budget_inr=req.budget_inr)


@router.get("/recommend", response_model=OptimizationRecommendationResult)
def recommend_controls_get(budget: float = 10000000.0, db: Session = Depends(get_db)):
    """GET endpoint variant for recommending controls."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)
    return engine.solve_knapsack(controls=controls, budget_inr=budget)


@router.get("/efficient-frontier", response_model=List[EfficientFrontierPoint])
@router.get("/investment-curve", response_model=List[EfficientFrontierPoint])
def get_investment_curve(
    max_budget: float = Query(20000000.0, ge=1000.0),
    steps: int = Query(10, ge=2, le=50),
    db: Session = Depends(get_db)
):
    """Tier 1 #2: Computes Investment-vs-Risk-Reduction (ROSI Curve) across budget scenarios."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)
    return engine.generate_efficient_frontier(controls=controls, max_budget_inr=max_budget, steps=steps)


@router.post("/multi-budget-compare")
def compare_multiple_budgets(req: MultiBudgetRequest, db: Session = Depends(get_db)):
    """Tier 2 #4: Multi-budget side-by-side comparison (e.g. ₹50L vs ₹1Cr vs ₹2Cr)."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)

    comparison = []
    for b in req.budgets:
        res = engine.solve_knapsack(controls=controls, budget_inr=b)
        comparison.append({
            "budget_inr": b,
            "total_allocated_cost_inr": res.total_cost_inr,
            "total_eal_reduction_inr": res.total_eal_reduction_inr,
            "residual_eal_inr": round(max(0.0, baseline_eal - res.total_eal_reduction_inr), 2),
            "portfolio_rosi_percent": res.portfolio_rosi_percent,
            "selected_controls_count": res.selected_controls_count,
            "selected_controls": [c.name for c in res.selected_controls]
        })

    return {
        "baseline_eal_inr": baseline_eal,
        "scenarios": comparison,
        "disclaimer": "Scenario estimate for decision support, not a guaranteed financial quote."
    }


@router.get("/export/csv")
def export_remediation_backlog_csv(budget: float = 10000000.0, db: Session = Depends(get_db)):
    """Tier 2 #5: Exports recommended remediation backlog as a CSV download."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)
    res = engine.solve_knapsack(controls=controls, budget_inr=budget)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Control ID", "Name", "Category", "Cost (INR)", "Efficacy", "Status", "MITRE Techniques"])

    for c in res.selected_controls:
        writer.writerow([
            c.id, c.name, c.category, c.cost_inr, c.efficacy, c.status,
            ", ".join(c.mitre_technique_ids or [])
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=remediation_backlog_budget_{int(budget)}.csv"}
    )


@router.get("/export/jira")
def export_remediation_backlog_jira(budget: float = 10000000.0, db: Session = Depends(get_db)):
    """Tier 2 #5: Exports recommended remediation backlog as Jira task payload."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)
    res = engine.solve_knapsack(controls=controls, budget_inr=budget)

    jira_issues = []
    for c in res.selected_controls:
        jira_issues.append({
            "project": {"key": "CYBER"},
            "summary": f"[CyberLens Remediation] {c.name}",
            "description": f"Recommended security control allocation from CyberLens ILP Optimizer.\nCategory: {c.category}\nEstimated Cost: ₹{c.cost_inr:,.2f}\nEfficacy: {c.efficacy * 100}%\nMITRE Techniques: {', '.join(c.mitre_technique_ids or [])}",
            "issuetype": {"name": "Task"},
            "priority": {"name": "High" if c.efficacy > 0.8 else "Medium"},
            "customfield_cost_inr": c.cost_inr
        })

    return {
        "project_key": "CYBER",
        "total_issues": len(jira_issues),
        "issues": jira_issues
    }
