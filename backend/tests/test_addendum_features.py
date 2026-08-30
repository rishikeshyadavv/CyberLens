"""Tests for Addendum v2 credibility + demo features (D2).

Covers: hash-chain tamper evidence, demo reset/status, PDF report, read-only
query guard, SHAP driver attribution endpoint, RBI 2026 framework tagging,
optimization control-economics fields, schema validation (404/422), and the
locked compliance disclaimer.
"""
import pytest

from app.ledger import chain
from app.models.ledger_entry import LedgerEntry
from app.compliance.frameworks import FRAMEWORKS_REGISTRY
from app.compliance.evaluator import COMPLIANCE_DISCLAIMER
from app.optimization.ilp_solver import (
    PuLPOptimizationEngine,
    calculate_net_benefit,
    calculate_benefit_to_cost,
    CONTROL_ECONOMICS_DISCLAIMER,
)


# ---------------------------------------------------------------------------
# Hash-chain tamper evidence (C0a)
# ---------------------------------------------------------------------------
def test_ledger_chain_append_and_verify_intact(db_session):
    a = chain.append_entry(db_session, "demo_reset", {"assets": 8, "eal_inr": 1_000_000})
    b = chain.append_entry(db_session, "risk_recompute", {"eal_inr": 900_000})
    db_session.commit()

    result = chain.verify_chain(db_session)
    assert result["chain_valid"] is True
    assert result["integrity"] == "INTACT"
    assert result["total_entries"] == 2
    assert result["valid_entries"] == 2

    # Entries are hash-linked: block_hash depends on previous block_hash
    a_block = db_session.query(LedgerEntry).filter_by(seq=a.seq).one()
    b_entry = db_session.query(LedgerEntry).filter_by(seq=b.seq).one()
    assert a_block.block_hash is not None
    assert a_block.previous_hash is None
    assert b_entry.previous_hash == a_block.block_hash
    assert b_entry.block_hash != a_block.block_hash


def test_ledger_chain_detects_tampered_payload(db_session):
    chain.append_entry(db_session, "demo_reset", {"assets": 8, "eal_inr": 1_000_000})
    db_session.commit()

    assert chain.verify_chain(db_session)["integrity"] == "INTACT"

    # Tamper: mutate the stored payload on disk (DB row) without recomputing hash
    entry = db_session.query(LedgerEntry).one()
    entry.payload = {"assets": 99, "eal_inr": 9_000_000}
    db_session.commit()

    result = chain.verify_chain(db_session)
    assert result["chain_valid"] is False
    assert result["integrity"] == "COMPROMISED"
    assert result["valid_entries"] == 0


def test_ledger_router_append_verify_entries_and_validation(client):
    resp = client.post("/api/v1/ledger", json={"entry_type": "demo_reset", "payload": {"x": 1}})
    assert resp.status_code == 201
    assert resp.json()["total_entries"] == 1

    verify = client.get("/api/v1/ledger/verify")
    assert verify.status_code == 200
    assert verify.json()["integrity"] == "INTACT"

    entries = client.get("/api/v1/ledger/entries")
    assert entries.status_code == 200
    assert len(entries.json()) == 1

    # Empty entry_type -> 422
    bad = client.post("/api/v1/ledger", json={"entry_type": "   "})
    assert bad.status_code == 422


# ---------------------------------------------------------------------------
# Demo reset + status (C0c)
# ---------------------------------------------------------------------------
def test_demo_reset_reseeds_and_records_ledger(client):
    reset = client.post("/api/v1/demo/reset")
    assert reset.status_code == 200
    data = reset.json()
    assert data["status"] == "reset_complete"
    assert data["ingestion"]["assets_ingested"] > 0
    assert data["risk"]["eal_inr"] > 0
    assert data["ledger_entry_id"] is not None

    status = client.get("/api/v1/demo/status")
    assert status.status_code == 200
    st = status.json()
    assert st["assets"] > 0
    assert st["vulnerabilities"] > 0
    assert st["ledger"]["integrity"] == "INTACT"


# ---------------------------------------------------------------------------
# PDF report (C0b)
# ---------------------------------------------------------------------------
def test_pdf_report_generates(client):
    client.post("/api/v1/demo/reset")
    resp = client.get("/api/v1/report/pdf")
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/pdf"
    assert resp.content.startswith(b"%PDF-")


# ---------------------------------------------------------------------------
# Read-only query guard (zero-hallucination, PRD §17)
# ---------------------------------------------------------------------------
def test_query_is_read_only(client):
    resp = client.post("/api/v1/query/", json={"prompt": "What is our EAL?"})
    assert resp.status_code == 200
    assert resp.json()["is_read_only"] is True


# ---------------------------------------------------------------------------
# SHAP driver attribution endpoint (A7)
# ---------------------------------------------------------------------------
def test_risk_drivers_endpoint(client):
    client.post("/api/v1/demo/reset")
    resp = client.get("/api/v1/risk/drivers")
    assert resp.status_code == 200
    data = resp.json()
    assert "attribution_available" in data
    assert "message" in data


# ---------------------------------------------------------------------------
# RBI Cyber Security Directions 2026 (A3)
# ---------------------------------------------------------------------------
def test_rbi_framework_is_2026_directions():
    fw = FRAMEWORKS_REGISTRY["rbi_csf"]
    assert fw.version == "2026"
    assert "2026" in fw.name
    assert fw.revision_date is not None and len(fw.revision_date) > 0


# ---------------------------------------------------------------------------
# Optimization control-economics output (A5)
# ---------------------------------------------------------------------------
def test_net_benefit_and_b2c_formulas():
    annual_reduction = 2_500_000.0
    cost = 1_000_000.0
    assert calculate_net_benefit(annual_reduction, cost) == pytest.approx(1_500_000.0)
    assert calculate_benefit_to_cost(annual_reduction, cost) == pytest.approx(2.5)


def test_solver_excludes_implemented_from_purchasable():
    controls = [
        {"id": "c1", "name": "MFA", "category": "IAM", "cost_inr": 1_000_000, "efficacy": 0.8, "status": "PROPOSED"},
        {"id": "c2", "name": "EDR", "category": "EDR", "cost_inr": 500_000, "efficacy": 0.7, "status": "IMPLEMENTED"},
        {"id": "c3", "name": "Patching", "category": "PATCHING", "cost_inr": 300_000, "efficacy": 0.5, "status": "PROPOSED"},
    ]
    engine = PuLPOptimizationEngine(baseline_eal_inr=10_000_000)
    res = engine.solve_knapsack(controls=controls, budget_inr=5_000_000)

    selected_ids = [c.id for c in res.selected_controls]
    assert "c2" not in selected_ids  # already implemented -> not purchasable
    assert res.solver_status.startswith("Optimal")
    assert res.disclaimer == CONTROL_ECONOMICS_DISCLAIMER
    # Portfolio-level figures present
    assert res.portfolio_net_benefit_inr >= 0
    assert res.portfolio_benefit_to_cost_ratio >= 0


# ---------------------------------------------------------------------------
# Compliance disclaimer (A2)
# ---------------------------------------------------------------------------
def test_compliance_disclaimer_locked(client):
    resp = client.get("/api/v1/compliance/disclaimer")
    assert resp.status_code == 200
    text = resp.json()["disclaimer"]
    assert text == COMPLIANCE_DISCLAIMER
    # The disclaimer must explicitly negate certification (maps/evidence only).
    assert "not certif" in text.lower()


# ---------------------------------------------------------------------------
# Schema validation -> 422 (A6)
# ---------------------------------------------------------------------------
def test_invalid_cvss_schema_422():
    from pydantic import ValidationError
    from app.schemas.vulnerability import VulnerabilityCreate

    with pytest.raises(ValidationError):
        VulnerabilityCreate(
            cve_id="CVE-2024-0001",
            title="X",
            severity="HIGH",
            cvss_score=11.0,  # out of 0-10 range
            epss_score=0.5,
            source="nvd_cve",
        )


def test_unknown_compliance_framework_404(client):
    resp = client.get("/api/v1/compliance/coverage/nonexistent_fw")
    assert resp.status_code == 404
