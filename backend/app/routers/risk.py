from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone

from app.database import get_db
from app.models.asset import Asset
from app.models.vulnerability import Vulnerability
from app.models.risk_snapshot import RiskSnapshot
from app.risk.fair_engine import FAIRMonteCarloEngine, OrgRiskResult

router = APIRouter(prefix="/risk", tags=["Risk Engine"])

@router.post("/recompute", response_model=OrgRiskResult)
def recompute_risk(
    iterations: int = 10000,
    expected_refresh_hours: float = 24.0,
    db: Session = Depends(get_db)
):
    """Executes FAIR Monte Carlo simulation across all database assets and vulnerabilities."""
    assets = db.query(Asset).all()

    # Build asset data structure with associated vulnerabilities
    asset_data_list = []
    for asset in assets:
        vulns = db.query(Vulnerability).filter(
            Vulnerability.affected_asset_id == asset.id
        ).all()

        vuln_list = [
            {
                "id": v.id,
                "cve_id": v.cve_id,
                "title": v.title,
                "severity": v.severity,
                "cvss_score": v.cvss_score,
                "epss_score": v.epss_score
            }
            for v in vulns
        ]

        # Determine asset business unit (or default to Infrastructure/Enterprise)
        bu = "Core Infrastructure"
        if asset.asset_type in ["DATABASE", "CLOUD_RESOURCE"]:
            bu = "Cloud & Data Operations"
        elif asset.asset_type in ["ENDPOINT", "IDENTITY_PROVIDER"]:
            bu = "User Workplace Services"

        asset_data_list.append({
            "id": asset.id,
            "name": asset.name,
            "asset_type": asset.asset_type,
            "business_unit": bu,
            "criticality": asset.criticality,
            "flagged_for_review": asset.flagged_for_review,
            "updated_at": asset.updated_at,
            "vulnerabilities": vuln_list
        })

    engine = FAIRMonteCarloEngine(iterations=iterations, seed=42)
    org_result = engine.run_full_simulation(
        assets=asset_data_list,
        expected_refresh_hours=expected_refresh_hours
    )

    # Persist Risk Snapshot in PostgreSQL
    snapshot = RiskSnapshot(
        eal_inr=org_result.eal_inr,
        var_95_inr=org_result.var_95_inr,
        rosi=org_result.rosi,
        currency=org_result.currency,
        confidence=org_result.confidence,
        total_assets=org_result.total_assets,
        total_vulnerabilities=org_result.total_vulnerabilities,
        business_units=[bu.model_dump(mode="json") for bu in org_result.business_units],
        asset_breakdown=[ast.model_dump(mode="json") for ast in org_result.asset_breakdown],
        computed_at=org_result.computed_at
    )
    db.add(snapshot)
    db.commit()

    return org_result

@router.get("/summary")
def get_risk_summary(db: Session = Depends(get_db)):
    """Returns the latest FAIR Monte Carlo risk summary from DB or empty state."""
    latest = (
        db.query(RiskSnapshot)
        .order_by(RiskSnapshot.computed_at.desc())
        .first()
    )

    if latest:
        return {
            "eal_inr": latest.eal_inr,
            "var_95_inr": latest.var_95_inr,
            "rosi": latest.rosi,
            "currency": latest.currency,
            "confidence": latest.confidence,
            "computed_at": latest.computed_at.isoformat(),
            "total_assets": latest.total_assets,
            "total_vulnerabilities": latest.total_vulnerabilities,
            "status": "computed"
        }

    return {
        "eal_inr": None,
        "var_95_inr": None,
        "rosi": None,
        "currency": "INR",
        "confidence": "UNTESTED",
        "computed_at": datetime.now(timezone.utc).isoformat(),
        "total_assets": 0,
        "total_vulnerabilities": 0,
        "status": "empty"
    }

@router.get("/breakdown")
def get_risk_breakdown(db: Session = Depends(get_db)):
    """Returns detailed asset and business-unit level risk breakdowns."""
    latest = (
        db.query(RiskSnapshot)
        .order_by(RiskSnapshot.computed_at.desc())
        .first()
    )

    if not latest:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No risk calculation snapshot available. Run POST /risk/recompute first."
        )

    return {
        "computed_at": latest.computed_at.isoformat(),
        "confidence": latest.confidence,
        "business_units": latest.business_units,
        "asset_breakdown": latest.asset_breakdown
    }
