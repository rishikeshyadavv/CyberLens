from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any, Optional
from app.database import get_db
from app.models.asset import Asset
from app.models.vulnerability import Vulnerability
from app.models.control import Control
from app.models.identity import Identity
from app.models.ingestion_log import IngestionLog
from app.ingestion.pipeline import run_ingestion_pipeline

router = APIRouter(prefix="/ingestion", tags=["Ingestion"])

@router.get("/status")
def get_ingestion_status(db: Session = Depends(get_db)):
    """Returns current telemetry ingestion statistics and recent logs."""
    total_assets = db.query(Asset).count()
    total_vulns = db.query(Vulnerability).count()
    total_controls = db.query(Control).count()
    total_identities = db.query(Identity).count()
    flagged_assets = db.query(Asset).filter(Asset.flagged_for_review == True).count()

    recent_logs = (
        db.query(IngestionLog)
        .order_by(IngestionLog.timestamp.desc())
        .limit(10)
        .all()
    )

    return {
        "status": "active" if (total_assets + total_vulns) > 0 else "idle",
        "counts": {
            "assets": total_assets,
            "vulnerabilities": total_vulns,
            "controls": total_controls,
            "identities": total_identities,
            "flagged_for_review": flagged_assets
        },
        "data_sources": ["nvd_cve_2.0", "cisa_kev", "first_epss", "mitre_attack_stix", "synthetic_siem_iam_edr_cspm"],
        "last_intel_refresh_at": recent_logs[0].timestamp.isoformat() if recent_logs and recent_logs[0].timestamp else None,
        "recent_logs": [
            {
                "id": log.id,
                "source": log.source,
                "status": log.status,
                "records_processed": log.records_processed,
                "records_failed": log.records_failed,
                "reason": log.reason,
                "timestamp": log.timestamp.isoformat() if log.timestamp else None,
            }
            for log in recent_logs
        ]
    }

@router.post("/trigger")
def trigger_ingestion(use_live_nvd: bool = False, db: Session = Depends(get_db)):
    """Triggers the full ingestion pipeline to ingest NVD & synthetic telemetry."""
    summary = run_ingestion_pipeline(db, use_live_nvd=use_live_nvd)
    return {
        "message": "Ingestion pipeline executed successfully.",
        "summary": summary
    }
