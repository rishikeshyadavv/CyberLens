from fastapi import APIRouter, Depends, HTTPException, Header, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from app.database import get_db
from app.query.ai_decision_support import (
    generate_mitigation_recommendations,
    execute_read_only_query,
    run_scenario_simulation,
    QueryAnswer,
    SimulationResult,
    MitigationRecommendation
)

router = APIRouter(prefix="/query", tags=["AI Decision Support & Query"])

class QueryRequestInput(BaseModel):
    prompt: str
    role: str = "AUDITOR"

class ScenarioRequestInput(BaseModel):
    scenario: str = "mfa_rollout"
    role: str = "AUDITOR"

class AdminUpdateRequestInput(BaseModel):
    connector_id: str
    config: Dict[str, Any]
    role: str = "AUDITOR"

@router.post("/", response_model=QueryAnswer)

@router.post("", response_model=QueryAnswer)
def run_read_only_query(
    req: QueryRequestInput,
    db: Session = Depends(get_db)
):
    """Executes read-only NL query summarizing pre-computed risk data without hallucinating monetary values (PRD FR-7)."""
    return execute_read_only_query(prompt=req.prompt, db=db)

@router.get("/recommendations", response_model=List[MitigationRecommendation])
def get_mitigations(db: Session = Depends(get_db)):
    """Returns prioritized, quantified mitigation recommendations with effort tags (PRD FR-6)."""
    return generate_mitigation_recommendations(db)

@router.post("/simulate", response_model=SimulationResult)
@router.post("/simulate/mfa-rollout", response_model=SimulationResult)
def simulate_scenario(
    req: Optional[ScenarioRequestInput] = None,
    scenario: Optional[str] = "mfa_rollout",
    x_user_role: Optional[str] = Header("AUDITOR", alias="X-User-Role"),
    db: Session = Depends(get_db)
):
    """Computes before/after EAL simulation without mutating stored data (PRD FR-8). Auditor role permitted."""
    selected_scenario = req.scenario if req else (scenario or "mfa_rollout")
    user_role = req.role if req else (x_user_role or "AUDITOR")
    return run_scenario_simulation(scenario_type=selected_scenario, user_role=user_role, db=db)

@router.post("/admin/update-connector")
def update_connector_config(
    req: AdminUpdateRequestInput
):
    """Simulated admin connector configuration update endpoint. Enforces Auditor role restriction (PRD FR-16)."""
    if req.role.upper() in ["AUDITOR", "READ_ONLY"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Permission Denied: Auditor role cannot modify connector configurations, budgets, or live data parameters."
        )
    return {"status": "success", "message": "Connector config updated successfully."}
