import logging
from datetime import datetime, timezone, date
from typing import Dict, Any
from sqlalchemy.orm import Session

from app.models.asset import Asset
from app.models.vulnerability import Vulnerability
from app.models.control import Control
from app.models.identity import Identity
from app.models.ingestion_log import IngestionLog
from app.models.attack_technique import AttackTechnique
from app.models.industry_loss_prior import IndustryLossPrior
from app.ingestion.synthetic_connector import SyntheticTelemetryConnector
from app.ingestion.nvd_connector import NVDConnector
from app.ingestion.kev_connector import CISA_KEV_Connector
from app.ingestion.epss_connector import EPSSConnector
from app.ingestion.attack_connector import MITREAttackConnector
from app.risk.risk_calibration import load_calibration_reference

logger = logging.getLogger(__name__)

def run_ingestion_pipeline(db: Session, use_live_nvd: bool = False) -> Dict[str, Any]:
    """Runs standardized ingestion pipeline across telemetry, NVD, KEV, EPSS, & MITRE ATT&CK feeds."""
    summary = {
        "assets_ingested": 0,
        "vulnerabilities_ingested": 0,
        "controls_ingested": 0,
        "identities_ingested": 0,
        "kev_vulnerabilities_matched": 0,
        "attack_techniques_ingested": 0,
        "default_criticality_flagged": 0,
        "failures": []
    }

    # 1. Fetch Real Enrichment Feeds (KEV & EPSS Lookups)
    kev_connector = CISA_KEV_Connector()
    kev_lookup = kev_connector.get_kev_lookup(use_live=use_live_nvd)

    epss_connector = EPSSConnector()
    epss_lookup = epss_connector.get_cached_epss_lookup()

    # 2. Ingest Synthetic Telemetry (SIEM / IAM / EDR / CSPM / Controls)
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

        # Ingest Vulnerabilities (Enriched with KEV & EPSS)
        for vuln_schema in synth_data["vulnerabilities"]:
            if not vuln_schema:
                continue
            affected_asset_id = None
            if vuln_schema.affected_asset_id and vuln_schema.affected_asset_id in asset_map:
                affected_asset_id = asset_map[vuln_schema.affected_asset_id]

            cve = vuln_schema.cve_id
            kev_info = kev_lookup.get(cve, {}) if cve else {}
            epss_info = epss_connector.get_epss_score(cve, vuln_schema.cvss_score)

            is_kev = kev_info.get("is_kev", False)
            if is_kev:
                summary["kev_vulnerabilities_matched"] += 1

            kev_date = None
            if kev_info.get("date_added"):
                try:
                    kev_date = datetime.strptime(kev_info["date_added"], "%Y-%m-%d").date()
                except Exception:
                    pass

            vuln_obj = Vulnerability(
                cve_id=cve,
                title=vuln_schema.title,
                description=vuln_schema.description,
                severity=vuln_schema.severity,
                cvss_score=vuln_schema.cvss_score,
                epss_score=epss_info["epss_score"],
                epss_percentile=epss_info["epss_percentile"],
                is_kev=is_kev,
                kev_date_added=kev_date,
                cwe_id=vuln_schema.cwe_id,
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
        error_msg = f"Synthetic telemetry ingestion failed: {str(e)}"
        logger.error(error_msg)
        summary["failures"].append({"source": synthetic_source, "reason": str(e)})

    # 3. Ingest NVD/CVE Feed
    nvd_source = "nvd_cve"
    try:
        nvd_connector = NVDConnector()
        nvd_vulns = nvd_connector.get_normalized_vulnerabilities(use_live=use_live_nvd)

        count = 0
        for vuln_schema in nvd_vulns:
            if not vuln_schema:
                continue
            cve = vuln_schema.cve_id
            kev_info = kev_lookup.get(cve, {}) if cve else {}
            epss_info = epss_connector.get_epss_score(cve, vuln_schema.cvss_score)

            is_kev = kev_info.get("is_kev", False)
            if is_kev:
                summary["kev_vulnerabilities_matched"] += 1

            kev_date = None
            if kev_info.get("date_added"):
                try:
                    kev_date = datetime.strptime(kev_info["date_added"], "%Y-%m-%d").date()
                except Exception:
                    pass

            vuln_obj = Vulnerability(
                cve_id=cve,
                title=vuln_schema.title,
                description=vuln_schema.description,
                severity=vuln_schema.severity,
                cvss_score=vuln_schema.cvss_score,
                epss_score=epss_info["epss_score"],
                epss_percentile=epss_info["epss_percentile"],
                is_kev=is_kev,
                kev_date_added=kev_date,
                cwe_id=vuln_schema.cwe_id,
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

    # 4. Ingest MITRE ATT&CK STIX Techniques
    try:
        attack_connector = MITREAttackConnector()
        techs = attack_connector.get_normalized_techniques(use_live=False)
        for tech in techs:
            existing = db.query(AttackTechnique).filter(AttackTechnique.technique_id == tech["technique_id"]).first()
            if not existing:
                db.add(AttackTechnique(**tech))
                summary["attack_techniques_ingested"] += 1
        db.commit()
    except Exception as e:
        db.rollback()
        logger.warning(f"ATT&CK technique ingestion warning: {e}")

    # 5. Ingest DBIR / IBM Industry Loss Priors
    try:
        calib_data = load_calibration_reference()
        priors = calib_data.get("industry_priors", {})
        for ind_code, p in priors.items():
            existing = db.query(IndustryLossPrior).filter(IndustryLossPrior.industry == ind_code).first()
            if not existing:
                db.add(IndustryLossPrior(
                    industry=ind_code,
                    attack_pattern="GENERAL",
                    frequency_pct=float(p.get("annual_breach_probability", 0.35)),
                    avg_cost_per_record=float(p.get("avg_cost_per_record_inr", 15000.0)),
                    source=str(p.get("source", "DBIR/IBM")),
                    source_year=int(p.get("source_year", 2024))
                ))
        db.commit()
    except Exception as e:
        db.rollback()
        logger.warning(f"Industry priors ingestion warning: {e}")

    return summary
