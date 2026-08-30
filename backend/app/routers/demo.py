from datetime import datetime, timezone
from typing import Dict, Any

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.asset import Asset
from app.models.vulnerability import Vulnerability
from app.models.control import Control
from app.models.identity import Identity
from app.models.risk_snapshot import RiskSnapshot
from app.models.ledger_entry import LedgerEntry
from app.ingestion.pipeline import run_ingestion_pipeline
from app.risk.fair_engine import FAIRMonteCarloEngine
from app.ledger import chain

router = APIRouter(prefix="/demo", tags=["Demo"])

_DELETE_ORDER = [
    LedgerEntry,
    RiskSnapshot,
    Vulnerability,
    Identity,
    Control,
    Asset,
]


@router.post("/reset")
def reset_demo(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Resets the demo: clears existing data, reseeds the synthetic fixture,
    recomputes risk, and records a tamper-evident ledger entry. Deterministic seed."""
    # 1. Clear existing domain data (leaf tables first to respect SET NULL FKs)
    for model in _DELETE_ORDER:
        db.query(model).delete()
    db.commit()

    # 2. Reseed synthetic telemetry (synthetic only, no live NVD)
    summary = run_ingestion_pipeline(db, use_live_nvd=False)

    # 3. Recompute risk for the freshly ingested state
    engine = FAIRMonteCarloEngine(iterations=10000, seed=42)
    assets = db.query(Asset).all()
    asset_data_list = []
    for asset in assets:
        vulns = db.query(Vulnerability).filter(Vulnerability.affected_asset_id == asset.id).all()
        vuln_list = [
            {"id": v.id, "cve_id": v.cve_id, "title": v.title,
             "severity": v.severity, "cvss_score": v.cvss_score, "epss_score": v.epss_score}
            for v in vulns
        ]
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
            "vulnerabilities": vuln_list,
        })

    org_result = engine.run_full_simulation(
        assets=asset_data_list,
        expected_refresh_hours=24.0,
    )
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
        computed_at=org_result.computed_at,
    )
    db.add(snapshot)
    db.commit()

    # 4. Append tamper-evident ledger entry recording the demo reset
    entry = chain.append_entry(
        db,
        "demo_reset",
        {
            "assets": org_result.total_assets,
            "vulnerabilities": org_result.total_vulnerabilities,
            "eal_inr": org_result.eal_inr,
            "reset_at": datetime.now(timezone.utc).isoformat(),
        },
    )
    db.commit()

    return {
        "status": "reset_complete",
        "ingestion": summary,
        "risk": {
            "eal_inr": org_result.eal_inr,
            "var_95_inr": org_result.var_95_inr,
            "computed_at": org_result.computed_at.isoformat(),
        },
        "ledger_entry_id": entry.id,
    }


@router.get("/status")
def demo_status(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Returns current demo data-state summary."""
    ledger_result = chain.verify_chain(db)
    latest = db.query(RiskSnapshot).order_by(RiskSnapshot.computed_at.desc()).first()
    return {
        "assets": db.query(Asset).count(),
        "vulnerabilities": db.query(Vulnerability).count(),
        "controls": db.query(Control).count(),
        "identities": db.query(Identity).count(),
        "ledger": {"total_entries": ledger_result["total_entries"], "integrity": ledger_result["integrity"]},
        "risk": {
            "eal_inr": latest.eal_inr if latest else None,
            "computed_at": latest.computed_at.isoformat() if latest else None,
        },
    }
