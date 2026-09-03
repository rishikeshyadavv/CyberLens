import pytest
from unittest.mock import patch
from app.ingestion.kev_connector import CISA_KEV_Connector
from app.ingestion.epss_connector import EPSSConnector
from app.ingestion.attack_connector import MITREAttackConnector
from app.ingestion.nvd_connector import NVDConnector
from app.risk.risk_calibration import get_industry_priors, KEV_TEF_MULTIPLIER
from app.risk.fair_engine import FAIRMonteCarloEngine

def test_cisa_kev_connector_live_and_cached():
    connector = CISA_KEV_Connector()
    lookup = connector.get_kev_lookup(use_live=False)
    assert isinstance(lookup, dict)
    assert len(lookup) > 0
    cve = next(iter(lookup))
    assert "is_kev" in lookup[cve]
    assert lookup[cve]["is_kev"] is True

def test_cisa_kev_fallback_circuit_on_network_failure():
    """Deliberately trips fallback circuit by simulating an unresolvable network URL."""
    connector = CISA_KEV_Connector()
    with patch("httpx.get", side_effect=Exception("Simulated connection timeout / DNS failure")):
        catalog = connector.fetch_live_kev_feed()
        assert isinstance(catalog, dict)
        assert "vulnerabilities" in catalog
        assert len(catalog["vulnerabilities"]) > 0

def test_epss_connector_fallback_circuit_on_network_failure():
    """Deliberately trips EPSS API fallback circuit by simulating connection failure."""
    connector = EPSSConnector()
    with patch("httpx.get", side_effect=Exception("Simulated EPSS API failure")):
        res = connector.fetch_epss_for_cves(["CVE-2021-44228"])
        assert isinstance(res, dict)
        assert "CVE-2021-44228" in res
        assert res["CVE-2021-44228"]["epss_score"] > 0.8

def test_nvd_connector_fallback_circuit_on_network_failure():
    """Deliberately trips NVD API fallback circuit by simulating 500 error / timeout."""
    connector = NVDConnector()
    with patch("httpx.get", side_effect=Exception("Simulated NVD 503 Service Unavailable")):
        vulns = connector.get_normalized_vulnerabilities(use_live=True)
        assert isinstance(vulns, list)
        assert len(vulns) > 0

def test_mitre_attack_fallback_circuit_on_network_failure():
    """Deliberately trips MITRE STIX fallback circuit by simulating HTTP error."""
    connector = MITREAttackConnector()
    with patch("httpx.get", side_effect=Exception("Simulated STIX bundle timeout")):
        techs = connector.get_normalized_techniques(use_live=True)
        assert isinstance(techs, list)
        assert len(techs) > 0

def test_fair_engine_with_kev_and_epss():
    engine = FAIRMonteCarloEngine(iterations=100, seed=42, industry="BFSI")
    assets = [
        {
            "id": "ast-1",
            "name": "Production Payment Gateway",
            "asset_type": "SERVER",
            "business_unit": "Core Financials",
            "criticality": "CRITICAL",
            "vulnerabilities": [
                {
                    "cve_id": "CVE-2021-44228",
                    "title": "Log4Shell RCE",
                    "severity": "CRITICAL",
                    "cvss_score": 10.0,
                    "epss_score": 0.97,
                    "is_kev": True
                }
            ]
        }
    ]
    org_res = engine.run_full_simulation(assets)
    assert org_res.eal_inr > 0
    assert org_res.var_5_inr >= 0
    assert org_res.var_95_inr >= org_res.eal_inr
    assert org_res.kev_vulnerabilities_total == 1
