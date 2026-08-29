from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Union

from app.database import get_db
from app.models.control import Control
from app.compliance.frameworks import FRAMEWORKS_REGISTRY
from app.compliance.evaluator import ComplianceEvaluator, ComplianceReport

router = APIRouter(prefix="/compliance", tags=["Compliance"])

def _get_active_controls(db: Session) -> List[Dict[str, Any]]:
    controls = db.query(Control).all()
    if controls:
        return [
            {
                "id": c.id,
                "name": c.name,
                "category": c.category,
                "cost_inr": c.cost_inr,
                "status": c.status
            }
            for c in controls
        ]

    # Default synthetic controls if DB hasn't been populated yet
    return [
        {"name": "Mandatory MFA Enforcement", "category": "IAM", "status": "IMPLEMENTED"},
        {"name": "Next-Gen EDR Protection", "category": "EDR", "status": "IMPLEMENTED"},
        {"name": "Patch Management System", "category": "PATCHING", "status": "IMPLEMENTED"},
        {"name": "CSPM Cloud Posture Security", "category": "CSPM", "status": "IMPLEMENTED"},
        {"name": "Database Activity Audit", "category": "DATABASE", "status": "IMPLEMENTED"}
    ]

@router.get("/overview")
def get_compliance_overview(db: Session = Depends(get_db)):
    """Returns compliance framework coverage overview summary across all frameworks."""
    active_controls = _get_active_controls(db)
    evaluator = ComplianceEvaluator(active_controls=active_controls)

    summary_list = []
    for fw_id in FRAMEWORKS_REGISTRY:
        report = evaluator.evaluate_framework(fw_id)
        summary_list.append({
            "framework": report.framework_name,
            "version": report.framework_version,
            "revision_date": report.revision_date,
            "coverage_percentage": report.coverage_percentage,
            "gaps_count": report.gap_count
        })

    return {
        "frameworks": summary_list,
        "status": "active"
    }

@router.get("/coverage/{framework}")
def get_framework_coverage(framework: str, db: Session = Depends(get_db)):
    """Returns coverage report for specified framework (or 'all' for all 5 frameworks)."""
    active_controls = _get_active_controls(db)
    evaluator = ComplianceEvaluator(active_controls=active_controls)

    fw_key = framework.lower()

    if fw_key == "all":
        reports = {}
        for fid in FRAMEWORKS_REGISTRY:
            reports[fid] = evaluator.evaluate_framework(fid)
        return reports

    if fw_key not in FRAMEWORKS_REGISTRY:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Framework '{framework}' not recognized. Supported: {list(FRAMEWORKS_REGISTRY.keys())} or 'all'"
        )

    return evaluator.evaluate_framework(fw_key)

@router.get("/export/{framework}")
def export_framework_evidence(
    framework: str,
    format: str = Query("json", pattern="^(json|csv)$"),
    db: Session = Depends(get_db)
):
    """Exports compliance evidence report in JSON or CSV format."""
    active_controls = _get_active_controls(db)
    evaluator = ComplianceEvaluator(active_controls=active_controls)
    fw_key = framework.lower()

    if fw_key not in FRAMEWORKS_REGISTRY:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Framework '{framework}' not recognized. Supported: {list(FRAMEWORKS_REGISTRY.keys())}"
        )

    report = evaluator.evaluate_framework(fw_key)

    if format == "csv":
        csv_content = evaluator.generate_csv_evidence(report)
        filename = f"{fw_key}_evidence_{report.framework_version}.csv"
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )

    return report
