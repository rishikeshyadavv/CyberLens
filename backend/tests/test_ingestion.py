import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.database import Base
from app.models.asset import Asset
from app.models.vulnerability import Vulnerability
from app.models.control import Control
from app.models.identity import Identity
from app.models.ingestion_log import IngestionLog
from app.schemas.asset import AssetCreate
from app.ingestion.normalizer import (
    normalize_siem_record,
    normalize_iam_record,
    normalize_edr_record,
    normalize_cspm_record,
    normalize_control_record,
    normalize_nvd_cve_item,
)
from app.ingestion.pipeline import run_ingestion_pipeline

# SQLite in-memory database fixture for isolated testing
@pytest.fixture
def db_session():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()

def test_normalization_all_source_types():
    """Test 1: Covers normalization of one record per source type (NVD, SIEM, IAM, EDR, CSPM)."""
    
    # 1. SIEM record normalization
    raw_siem = {
        "event_id": "s-1",
        "asset_name": "db-server-01",
        "asset_type": "DATABASE",
        "criticality": "CRITICAL",
        "vulnerability_title": "SQL Injection",
        "severity": "HIGH",
        "cvss_score": 8.5
    }
    asset_siem, vuln_siem = normalize_siem_record(raw_siem)
    assert asset_siem.name == "db-server-01"
    assert asset_siem.criticality == "CRITICAL"
    assert asset_siem.flagged_for_review is False
    assert vuln_siem.title == "SQL Injection"
    assert vuln_siem.source == "siem"

    # 2. IAM record normalization
    raw_iam = {
        "record_id": "i-1",
        "username": "alice",
        "email": "alice@org.com",
        "role": "ADMIN",
        "mfa_enabled": True,
        "privileged": True,
        "asset_name": "idp-okta",
        "criticality": "HIGH"
    }
    asset_iam, identity_iam = normalize_iam_record(raw_iam)
    assert asset_iam.name == "idp-okta"
    assert identity_iam.username == "alice"
    assert identity_iam.mfa_enabled is True
    assert identity_iam.privileged is True

    # 3. EDR record normalization
    raw_edr = {
        "edr_id": "e-1",
        "hostname": "wkstn-john",
        "asset_type": "ENDPOINT",
        "criticality": "MEDIUM",
        "vulnerability_title": "Ransomware Signature",
        "cvss_score": 7.0
    }
    asset_edr, vuln_edr = normalize_edr_record(raw_edr)
    assert asset_edr.hostname == "wkstn-john"
    assert asset_edr.criticality == "MEDIUM"
    assert vuln_edr.source == "edr"

    # 4. CSPM record normalization
    raw_cspm = {
        "cspm_id": "c-1",
        "cloud_id": "arn:aws:s3:::open-bucket",
        "asset_name": "open-bucket",
        "asset_type": "CLOUD_RESOURCE",
        "criticality": "HIGH",
        "vulnerability_title": "Public Read S3 Bucket"
    }
    asset_cspm, vuln_cspm = normalize_cspm_record(raw_cspm)
    assert asset_cspm.cloud_id == "arn:aws:s3:::open-bucket"
    assert vuln_cspm.source == "cspm"

    # 5. NVD record normalization
    raw_nvd = {
        "cve": {
            "id": "CVE-2024-9999",
            "descriptions": [{"lang": "en", "value": "Test vulnerability"}],
            "metrics": {
                "cvssMetricV31": [
                    {
                        "cvssData": {
                            "baseScore": 9.0,
                            "baseSeverity": "CRITICAL"
                        }
                    }
                ]
            }
        }
    }
    vuln_nvd = normalize_nvd_cve_item(raw_nvd)
    assert vuln_nvd.cve_id == "CVE-2024-9999"
    assert vuln_nvd.cvss_score == 9.0
    assert vuln_nvd.severity == "CRITICAL"
    assert vuln_nvd.source == "nvd_cve"

def test_missing_criticality_default_behavior():
    """Test 2: Covers missing-criticality default-to-conservative behavior (PRD §6.1)."""
    
    # Unrated / None criticality asset
    unrated_raw = {
        "name": "unlabeled-workstation",
        "asset_type": "ENDPOINT",
        "criticality": None
    }
    asset_schema = AssetCreate(**unrated_raw)
    assert asset_schema.criticality == "HIGH"
    assert asset_schema.flagged_for_review is True
    assert asset_schema.review_reason is not None
    assert "defaulted to HIGH" in asset_schema.review_reason

    # Empty string criticality asset
    empty_str_raw = {
        "name": "unlabeled-server",
        "asset_type": "SERVER",
        "criticality": ""
    }
    asset_schema_2 = AssetCreate(**empty_str_raw)
    assert asset_schema_2.criticality == "HIGH"
    assert asset_schema_2.flagged_for_review is True

def test_full_pipeline_ingestion(db_session):
    """Test 3: End-to-end ingestion pipeline execution into DB."""
    summary = run_ingestion_pipeline(db_session, use_live_nvd=False)
    
    assert summary["assets_ingested"] > 0
    assert summary["vulnerabilities_ingested"] > 0
    assert summary["identities_ingested"] > 0
    assert summary["controls_ingested"] > 0
    assert summary["default_criticality_flagged"] > 0
    
    # Verify DB counts
    assert db_session.query(Asset).count() == summary["assets_ingested"]
    assert db_session.query(Vulnerability).count() == summary["vulnerabilities_ingested"]
    assert db_session.query(Identity).count() == summary["identities_ingested"]
    assert db_session.query(Control).count() == summary["controls_ingested"]
    
    # Verify Ingestion Logs recorded
    logs = db_session.query(IngestionLog).all()
    assert len(logs) >= 2
    sources = [log.source for log in logs]
    assert "synthetic_telemetry" in sources
    assert "nvd_cve" in sources
