import logging
from typing import Dict, Any, Tuple, Optional
from app.schemas.asset import AssetCreate
from app.schemas.vulnerability import VulnerabilityCreate
from app.schemas.control import ControlCreate
from app.schemas.identity import IdentityCreate

logger = logging.getLogger(__name__)

def normalize_siem_record(raw: Dict[str, Any]) -> Tuple[Optional[AssetCreate], Optional[VulnerabilityCreate]]:
    """Normalizes raw SIEM event into Asset and optional Vulnerability models with error handling."""
    try:
        if not isinstance(raw, dict):
            return None, None

        asset = AssetCreate(
            name=raw.get("asset_name") or f"asset-{raw.get('event_id', 'unknown')}",
            asset_type=raw.get("asset_type", "SERVER"),
            criticality=raw.get("criticality"),
            ip_address=raw.get("ip_address"),
        )
        
        vuln = None
        if raw.get("vulnerability_title") or raw.get("cve_id"):
            vuln = VulnerabilityCreate(
                cve_id=raw.get("cve_id"),
                title=raw.get("vulnerability_title") or "SIEM Security Alert",
                description=raw.get("description"),
                severity=raw.get("severity", "HIGH"),
                cvss_score=float(raw.get("cvss_score", 7.0)),
                epss_score=float(raw.get("epss_score", 0.5)),
                source="siem"
            )
            
        return asset, vuln
    except Exception as e:
        logger.warning(f"Error normalizing SIEM record ({raw}): {e}")
        return None, None

def normalize_iam_record(raw: Dict[str, Any]) -> Tuple[Optional[AssetCreate], Optional[IdentityCreate]]:
    """Normalizes raw IAM record into Asset and Identity models with error handling."""
    try:
        if not isinstance(raw, dict):
            return None, None

        asset = AssetCreate(
            name=raw.get("asset_name") or f"idp-{raw.get('username', 'unknown')}",
            asset_type=raw.get("asset_type", "IDENTITY_PROVIDER"),
            criticality=raw.get("criticality"),
        )
        
        identity = IdentityCreate(
            username=raw.get("username", "unknown_user"),
            email=raw.get("email"),
            role=raw.get("role", "USER"),
            mfa_enabled=bool(raw.get("mfa_enabled", False)),
            privileged=bool(raw.get("privileged", False)),
        )
        
        return asset, identity
    except Exception as e:
        logger.warning(f"Error normalizing IAM record ({raw}): {e}")
        return None, None

def normalize_edr_record(raw: Dict[str, Any]) -> Tuple[Optional[AssetCreate], Optional[VulnerabilityCreate]]:
    """Normalizes raw EDR record into Endpoint Asset and Vulnerability models with error handling."""
    try:
        if not isinstance(raw, dict):
            return None, None

        asset = AssetCreate(
            name=raw.get("hostname") or f"endpoint-{raw.get('edr_id', 'unknown')}",
            asset_type=raw.get("asset_type", "ENDPOINT"),
            criticality=raw.get("criticality"),
            hostname=raw.get("hostname"),
            ip_address=raw.get("ip_address"),
        )
        
        vuln = None
        if raw.get("vulnerability_title") or raw.get("cve_id"):
            vuln = VulnerabilityCreate(
                cve_id=raw.get("cve_id"),
                title=raw.get("vulnerability_title") or "EDR Threat Indicator",
                severity=raw.get("severity", "MEDIUM"),
                cvss_score=float(raw.get("cvss_score", 5.0)),
                epss_score=float(raw.get("epss_score", 0.3)),
                source="edr"
            )
            
        return asset, vuln
    except Exception as e:
        logger.warning(f"Error normalizing EDR record ({raw}): {e}")
        return None, None

def normalize_cspm_record(raw: Dict[str, Any]) -> Tuple[Optional[AssetCreate], Optional[VulnerabilityCreate]]:
    """Normalizes raw CSPM finding into Cloud Resource Asset and Vulnerability models with error handling."""
    try:
        if not isinstance(raw, dict):
            return None, None

        asset = AssetCreate(
            name=raw.get("asset_name") or raw.get("cloud_id") or "cloud-resource-unnamed",
            asset_type=raw.get("asset_type", "CLOUD_RESOURCE"),
            criticality=raw.get("criticality"),
            cloud_id=raw.get("cloud_id"),
        )
        
        vuln = VulnerabilityCreate(
            cve_id=raw.get("cve_id"),
            title=raw.get("vulnerability_title") or "CSPM Cloud Misconfiguration",
            severity=raw.get("severity", "HIGH"),
            cvss_score=float(raw.get("cvss_score", 8.0)),
            epss_score=float(raw.get("epss_score", 0.4)),
            source="cspm"
        )
        
        return asset, vuln
    except Exception as e:
        logger.warning(f"Error normalizing CSPM record ({raw}): {e}")
        return None, None

def normalize_control_record(raw: Dict[str, Any]) -> Optional[ControlCreate]:
    """Normalizes control record into Control model with error handling."""
    try:
        if not isinstance(raw, dict):
            return None

        return ControlCreate(
            name=raw.get("name", "Unnamed Security Control"),
            category=raw.get("category", "GENERAL"),
            cost_inr=float(raw.get("cost_inr", 0.0)),
            efficacy=float(raw.get("efficacy", 0.5)),
            status=raw.get("status", "PROPOSED"),
            mitre_technique_ids=raw.get("mitre_technique_ids", [])
        )
    except Exception as e:
        logger.warning(f"Error normalizing Control record ({raw}): {e}")
        return None

def normalize_nvd_cve_item(item: Dict[str, Any]) -> Optional[VulnerabilityCreate]:
    """Normalizes NVD CVE API item into Vulnerability model with error handling."""
    try:
        if not isinstance(item, dict):
            return None

        cve_data = item.get("cve", {})
        cve_id = cve_data.get("id", "UNKNOWN-CVE")
        
        descriptions = cve_data.get("descriptions", [])
        desc_text = descriptions[0].get("value", "") if descriptions else ""
        
        metrics = cve_data.get("metrics", {})
        cvss_v31 = metrics.get("cvssMetricV31", [])
        
        base_score = 5.0
        severity = "MEDIUM"
        
        if cvss_v31:
            cvss_data = cvss_v31[0].get("cvssData", {})
            base_score = float(cvss_data.get("baseScore", 5.0))
            severity = cvss_data.get("baseSeverity", "MEDIUM")
            
        cwe_id = None
        weaknesses = cve_data.get("weaknesses", [])
        if weaknesses:
            desc_list = weaknesses[0].get("description", [])
            if desc_list:
                cwe_id = desc_list[0].get("value")

        return VulnerabilityCreate(
            cve_id=cve_id,
            title=f"NVD Vulnerability {cve_id}",
            description=desc_text,
            severity=severity,
            cvss_score=base_score,
            epss_score=0.1,
            cwe_id=cwe_id,
            source="nvd_cve",
            raw_data={"cve_id": cve_id, "status": cve_data.get("vulnStatus"), "cwe_id": cwe_id}
        )
    except Exception as e:
        logger.warning(f"Error normalizing NVD CVE item ({item}): {e}")
        return None
