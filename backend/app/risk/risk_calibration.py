"""Risk Engine Calibration Constants & Priors.

Grounds FAIR Monte Carlo calculations in real empirical datasets:
- CISA KEV (Known Exploited Vulnerabilities): Boosts Threat Event Frequency (TEF) by KEV_TEF_MULTIPLIER.
- FIRST.org EPSS: Blended with CVSS to compute true Vulnerability Likelihood.
- Verizon DBIR (2026) & IBM Cost of Data Breach (2024): Sets loss magnitude priors (min/likely/max) by industry sector (defaulting to BFSI).
"""

import json
import logging
from pathlib import Path
from typing import Dict, Any

logger = logging.getLogger(__name__)

# CISA KEV Threat Event Frequency Multiplier
# Documented rationale: CVEs listed on CISA KEV are actively exploited in the wild,
# multiplying expected threat events per year by 2.0x to 3.0x.
KEV_TEF_MULTIPLIER: float = 2.5

# EPSS & CVSS Blending Weights for Vulnerability Likelihood
CVSS_WEIGHT: float = 0.4
EPSS_WEIGHT: float = 0.6

# Default Calibration Data File
REFERENCE_DATA_PATH = Path(__file__).parent.parent / "fixtures" / "dbir_ibm_reference.json"

def load_calibration_reference() -> Dict[str, Any]:
    """Loads static calibration data transcribed from DBIR & IBM CODB reports."""
    if not REFERENCE_DATA_PATH.exists():
        logger.warning(f"DBIR/IBM reference file not found at {REFERENCE_DATA_PATH}. Using fallback priors.")
        return {
            "industry_priors": {
                "BFSI": {
                    "industry_name": "Banking, Financial Services & Insurance",
                    "annual_breach_probability": 0.38,
                    "avg_cost_per_record_inr": 15400.0,
                    "base_loss_min_inr": 2500000.0,
                    "base_loss_likely_inr": 12500000.0,
                    "base_loss_max_inr": 48000000.0,
                    "source": "Verizon DBIR 2026 & IBM Cost of Data Breach 2024",
                    "source_year": 2024
                }
            },
            "cwe_risk_factors": {}
        }
    with open(REFERENCE_DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)

def get_industry_priors(industry: str = "BFSI") -> Dict[str, Any]:
    """Retrieves industry loss magnitude and breach probability priors."""
    data = load_calibration_reference()
    priors = data.get("industry_priors", {})
    return priors.get(industry.upper(), priors.get("BFSI"))

def get_cwe_risk_factor(cwe_id: str) -> Dict[str, Any]:
    """Retrieves weakness classification details for SHAP attribution and explainability."""
    data = load_calibration_reference()
    factors = data.get("cwe_risk_factors", {})
    return factors.get(cwe_id, {"name": "Generic Software Weakness", "category": "GENERAL", "severity_weight": 1.0})
