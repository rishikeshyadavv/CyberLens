from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional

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
    
    # Default candidate controls if DB hasn't been ingested yet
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
def get_efficient_frontier(
    max_budget: float = Query(10000000.0, ge=1000.0),
    steps: int = Query(10, ge=2, le=50),
    db: Session = Depends(get_db)
):
    """Computes Investment-vs-Risk-Reduction Efficient Frontier curve (PRD FR-12)."""
    controls = _get_candidate_controls(db)
    baseline_eal = _get_baseline_eal(db)
    engine = PuLPOptimizationEngine(baseline_eal_inr=baseline_eal)
    return engine.generate_efficient_frontier(controls=controls, max_budget_inr=max_budget, steps=steps)
