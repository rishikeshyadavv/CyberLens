import pytest
from app.compliance.frameworks import FRAMEWORKS_REGISTRY
from app.compliance.evaluator import ComplianceEvaluator

def test_all_five_frameworks_version_tagging():
    """Verifies that all 5 required compliance frameworks exist and are tagged with explicit framework versions and revision dates."""
    required_frameworks = ["iso27001", "nist_csf", "cis_controls", "rbi_csf", "sebi_cscrf"]

    for fw_id in required_frameworks:
        assert fw_id in FRAMEWORKS_REGISTRY, f"Missing required framework {fw_id}"
        fw = FRAMEWORKS_REGISTRY[fw_id]
        assert fw.version is not None and len(fw.version) > 0
        assert fw.revision_date is not None and len(fw.revision_date) > 0

def test_compliance_evaluator_report():
    """Verifies compliance coverage report calculation and gap detection."""
    sample_controls = [
        {"name": "MFA Enforcement", "category": "IAM", "status": "IMPLEMENTED"},
        {"name": "EDR Agent", "category": "EDR", "status": "IMPLEMENTED"}
    ]

    evaluator = ComplianceEvaluator(active_controls=sample_controls)
    report = evaluator.evaluate_framework("iso27001")

    assert report.framework_id == "iso27001"
    assert report.framework_version == "2022"
    assert report.revision_date == "2022-10-25"
    assert report.total_requirements == 4
    assert report.mapped_count == 3
    assert report.gap_count == 1
    assert report.coverage_percentage == 75.0

def test_compliance_coverage_router_endpoints(client):
    """Verifies GET /api/v1/compliance/coverage/{framework} for all 5 frameworks against synthetic dataset."""
    # Ingest synthetic dataset
    client.post("/api/v1/ingestion/trigger")

    frameworks = ["iso27001", "nist_csf", "cis_controls", "rbi_csf", "sebi_cscrf"]

    for fw in frameworks:
        response = client.get(f"/api/v1/compliance/coverage/{fw}")
        assert response.status_code == 200
        data = response.json()
        assert data["framework_id"] == fw
        assert "framework_version" in data
        assert "revision_date" in data
        assert "coverage_percentage" in data
        assert "requirements" in data

    # Test 'all' endpoint
    all_resp = client.get("/api/v1/compliance/coverage/all")
    assert all_resp.status_code == 200
    all_data = all_resp.json()
    for fw in frameworks:
        assert fw in all_data

def test_compliance_export_csv_and_json(client):
    """Verifies GET /api/v1/compliance/export/{framework} produces JSON and CSV exports."""
    # CSV Export
    csv_resp = client.get("/api/v1/compliance/export/iso27001?format=csv")
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert "ISO/IEC 27001:2022" in csv_resp.text

    # JSON Export
    json_resp = client.get("/api/v1/compliance/export/iso27001?format=json")
    assert json_resp.status_code == 200
    assert json_resp.json()["framework_id"] == "iso27001"
