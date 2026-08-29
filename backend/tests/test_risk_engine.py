import pytest
import time
from datetime import datetime, timezone, timedelta
from app.risk.fair_engine import FAIRMonteCarloEngine, CRITICALITY_MULTIPLIERS

def test_criticality_weighting_differentiation():
    """Verifies that two assets with identical vulnerabilities but different criticality
    produce significantly different risk contribution scores (EAL & VaR).
    """
    engine = FAIRMonteCarloEngine(iterations=5000, seed=42)
    now = datetime.now(timezone.utc)

    identical_vulnerabilities = [
        {
            "id": "v-1",
            "cve_id": "CVE-2024-1234",
            "title": "Remote Code Execution",
            "severity": "CRITICAL",
            "cvss_score": 9.8,
            "epss_score": 0.85
        }
    ]

    # Asset A: CRITICAL criticality
    asset_critical, _ = engine.calculate_asset_risk(
        asset_id="ast-crit-1",
        asset_name="Core Payments DB",
        asset_type="DATABASE",
        business_unit="Core Operations",
        criticality="CRITICAL",
        flagged_for_review=False,
        last_telemetry_updated_at=now,
        vulnerabilities=identical_vulnerabilities
    )

    # Asset B: LOW criticality
    asset_low, _ = engine.calculate_asset_risk(
        asset_id="ast-low-1",
        asset_name="Test Sandbox Server",
        asset_type="SERVER",
        business_unit="QA",
        criticality="LOW",
        flagged_for_review=False,
        last_telemetry_updated_at=now,
        vulnerabilities=identical_vulnerabilities
    )

    # Assert that EAL and VaR for CRITICAL asset are higher than LOW asset
    assert asset_critical.eal_inr > asset_low.eal_inr
    assert asset_critical.var_95_inr > asset_low.var_95_inr

    # Ratio should reflect criticality multiplier ratio (3.5 vs 0.4 => ~8.75x)
    ratio = asset_critical.eal_inr / asset_low.eal_inr
    expected_ratio = CRITICALITY_MULTIPLIERS["CRITICAL"] / CRITICALITY_MULTIPLIERS["LOW"]
    assert pytest.approx(ratio, rel=0.15) == expected_ratio

def test_stale_telemetry_reduced_confidence_flagging():
    """Verifies PRD FR-5: reduced-confidence flagging when telemetry source
    hasn't reported within >2x expected refresh interval.
    """
    engine = FAIRMonteCarloEngine(iterations=1000, seed=42)
    now = datetime.now(timezone.utc)

    # Telemetry updated 72 hours ago (>2x 24-hour expected refresh interval)
    stale_timestamp = now - timedelta(hours=72)
    
    asset_stale, _ = engine.calculate_asset_risk(
        asset_id="ast-stale-1",
        asset_name="Stale Telemetry Host",
        asset_type="SERVER",
        business_unit="Ops",
        criticality="HIGH",
        flagged_for_review=False,
        last_telemetry_updated_at=stale_timestamp,
        vulnerabilities=[],
        expected_refresh_hours=24.0
    )

    assert asset_stale.stale_telemetry is True
    assert asset_stale.confidence == "REDUCED_CONFIDENCE"

    # Fresh telemetry (updated 2 hours ago)
    fresh_timestamp = now - timedelta(hours=2)
    asset_fresh, _ = engine.calculate_asset_risk(
        asset_id="ast-fresh-1",
        asset_name="Fresh Telemetry Host",
        asset_type="SERVER",
        business_unit="Ops",
        criticality="HIGH",
        flagged_for_review=False,
        last_telemetry_updated_at=fresh_timestamp,
        vulnerabilities=[],
        expected_refresh_hours=24.0
    )

    assert asset_fresh.stale_telemetry is False
    assert asset_fresh.confidence == "HIGH"

def test_full_risk_simulation_execution_speed_and_levels(db_session):
    """Verifies end-to-end Monte Carlo simulation execution on full dataset:
    - Returns org, BU, and asset level risk figures with computed_at & confidence flags.
    - Completes in under 5 seconds (well under 15 minutes).
    """
    from app.ingestion.pipeline import run_ingestion_pipeline
    from app.routers.risk import recompute_risk

    # 1. Ingest synthetic telemetry
    run_ingestion_pipeline(db_session, use_live_nvd=False)

    # 2. Time simulation computation
    start_time = time.time()
    org_result = recompute_risk(iterations=10000, expected_refresh_hours=24.0, db=db_session)
    elapsed = time.time() - start_time

    assert elapsed < 5.0  # Runs in fraction of a second

    # Assert 3-level risk figures
    assert org_result.eal_inr > 0.0
    assert org_result.var_95_inr > 0.0
    assert org_result.computed_at is not None
    assert org_result.confidence in ["HIGH", "REDUCED_CONFIDENCE"]

    # Business Units level
    assert len(org_result.business_units) > 0
    for bu in org_result.business_units:
        assert bu.eal_inr >= 0.0
        assert bu.var_95_inr >= 0.0
        assert bu.computed_at is not None

    # Asset level breakdown
    assert len(org_result.asset_breakdown) > 0
    for ast in org_result.asset_breakdown:
        assert ast.eal_inr >= 0.0
        assert ast.var_95_inr >= 0.0
        assert ast.computed_at is not None
