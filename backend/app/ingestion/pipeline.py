import logging
from datetime import datetime, timezone
from typing import Dict, Any
from sqlalchemy.orm import Session
from app.models.asset import Asset
from app.models.vulnerability import Vulnerability
from app.models.control import Control
from app.models.identity import Identity
from app.models.ingestion_log import IngestionLog
from app.ingestion.synthetic_connector import SyntheticTelemetryConnector
from app.ingestion.nvd_connector import NVDConnector

logger = logging.getLogger(__name__)

def run_ingestion_pipeline(db: Session, use_live_nvd: bool = False) -> Dict[str, Any]:
    """Runs full ingestion pipeline for synthetic telemetry & NVD CVE feed with error handling."""
    summary = {
        "assets_ingested": 0,
        "vulnerabilities_ingested": 0,
        "controls_ingested": 0,
        "identities_ingested": 0,
        "default_criticality_flagged": 0,
        "failures": []
    }

    # 1. Ingest Synthetic Telemetry (SIEM / IAM / EDR / CSPM / Controls)
    synthetic_source = "synthetic_telemetry"
    try:
        synth_connector = SyntheticTelemetryConnector()
        synth_data = synth_connector.get_normalized_records()

        # Ingest Assets
        asset_map = {}
        for asset_schema in synth_data["assets"]:
            if not asset_schema:
                continue
            asset_obj = Asset(
                name=asset_schema.name,
                asset_type=asset_schema.asset_type,
                criticality=asset_schema.criticality,
                flagged_for_review=asset_schema.flagged_for_review,
                review_reason=asset_schema.review_reason,
                owner=asset_schema.owner,
                ip_address=asset_schema.ip_address,
                hostname=asset_schema.hostname,
                cloud_id=asset_schema.cloud_id,
            )
            db.add(asset_obj)
            db.flush()
            asset_map[asset_schema.name] = asset_obj.id
            summary["assets_ingested"] += 1
            if asset_schema.flagged_for_review:
                summary["default_criticality_flagged"] += 1

        # Ingest Vulnerabilities
        for vuln_schema in synth_data["vulnerabilities"]:
            if not vuln_schema:
                continue
            affected_asset_id = None
            if vuln_schema.affected_asset_id and vuln_schema.affected_asset_id in asset_map:
                affected_asset_id = asset_map[vuln_schema.affected_asset_id]
                
            vuln_obj = Vulnerability(
                cve_id=vuln_schema.cve_id,
                title=vuln_schema.title,
                description=vuln_schema.description,
                severity=vuln_schema.severity,
                cvss_score=vuln_schema.cvss_score,
                epss_score=vuln_schema.epss_score,
                affected_asset_id=affected_asset_id,
                source=vuln_schema.source,
                raw_data=vuln_schema.raw_data,
            )
            db.add(vuln_obj)
            summary["vulnerabilities_ingested"] += 1

        # Ingest Identities
        for identity_schema in synth_data["identities"]:
            if not identity_schema:
                continue
            identity_obj = Identity(
                username=identity_schema.username,
                email=identity_schema.email,
                role=identity_schema.role,
                mfa_enabled=identity_schema.mfa_enabled,
                privileged=identity_schema.privileged,
            )
            db.add(identity_obj)
            summary["identities_ingested"] += 1

        # Ingest Controls
        for control_schema in synth_data["controls"]:
            if not control_schema:
                continue
            control_obj = Control(
                name=control_schema.name,
                category=control_schema.category,
                cost_inr=control_schema.cost_inr,
                efficacy=control_schema.efficacy,
                status=control_schema.status,
                mitre_technique_ids=control_schema.mitre_technique_ids,
            )
            db.add(control_obj)
            summary["controls_ingested"] += 1

        db.commit()

        log_entry = IngestionLog(
            source=synthetic_source,
            status="SUCCESS",
            records_processed=(
                summary["assets_ingested"] + summary["vulnerabilities_ingested"] +
                summary["identities_ingested"] + summary["controls_ingested"]
            ),
            records_failed=0,
            timestamp=datetime.now(timezone.utc)
        )
        db.add(log_entry)
        db.commit()

    except Exception as e:
        db.rollback()
        error_msg = f"Synthetic ingestion failed: {str(e)}"
        logger.error(error_msg)
        summary["failures"].append({"source": synthetic_source, "reason": str(e)})
        log_entry = IngestionLog(
            source=synthetic_source,
            status="FAILURE",
            records_processed=0,
            records_failed=1,
            reason=str(e),
            timestamp=datetime.now(timezone.utc)
        )
        db.add(log_entry)
        db.commit()

    # 2. Ingest NVD/CVE Feed
    nvd_source = "nvd_cve"
    try:
        nvd_connector = NVDConnector()
        nvd_vulns = nvd_connector.get_normalized_vulnerabilities(use_live=use_live_nvd)

        count = 0
        for vuln_schema in nvd_vulns:
            if not vuln_schema:
                continue
            vuln_obj = Vulnerability(
                cve_id=vuln_schema.cve_id,
                title=vuln_schema.title,
                description=vuln_schema.description,
                severity=vuln_schema.severity,
                cvss_score=vuln_schema.cvss_score,
                epss_score=vuln_schema.epss_score,
                source=vuln_schema.source,
                raw_data=vuln_schema.raw_data,
            )
            db.add(vuln_obj)
            count += 1
            summary["vulnerabilities_ingested"] += 1

        db.commit()

        log_entry = IngestionLog(
            source=nvd_source,
            status="SUCCESS",
            records_processed=count,
            records_failed=0,
            timestamp=datetime.now(timezone.utc)
        )
        db.add(log_entry)
        db.commit()

    except Exception as e:
        db.rollback()
        error_msg = f"NVD ingestion failed: {str(e)}"
        logger.error(error_msg)
        summary["failures"].append({"source": nvd_source, "reason": str(e)})
        log_entry = IngestionLog(
            source=nvd_source,
            status="FAILURE",
            records_processed=0,
            records_failed=1,
            reason=str(e),
            timestamp=datetime.now(timezone.utc)
        )
        db.add(log_entry)
        db.commit()

    return summary
