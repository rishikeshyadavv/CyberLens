import numpy as np
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional, Tuple
from pydantic import BaseModel

CRITICALITY_MULTIPLIERS = {
    "CRITICAL": 3.5,
    "HIGH": 2.0,
    "MEDIUM": 1.0,
    "LOW": 0.4
}

DEFAULT_REFRESH_INTERVAL_HOURS = 24.0

class AssetRiskResult(BaseModel):
    asset_id: str
    asset_name: str
    asset_type: str
    business_unit: str
    criticality: str
    flagged_for_review: bool
    eal_inr: float
    var_95_inr: float
    confidence: str
    computed_at: datetime
    stale_telemetry: bool = False
    vulnerabilities_count: int = 0

class BusinessUnitRiskResult(BaseModel):
    business_unit: str
    eal_inr: float
    var_95_inr: float
    confidence: str
    computed_at: datetime
    asset_count: int

class OrgRiskResult(BaseModel):
    eal_inr: float
    var_95_inr: float
    rosi: Optional[float] = None
    currency: str = "INR"
    confidence: str
    computed_at: datetime
    total_assets: int
    total_vulnerabilities: int
    business_units: List[BusinessUnitRiskResult]
    asset_breakdown: List[AssetRiskResult]

class FAIRMonteCarloEngine:
    def __init__(self, iterations: int = 10000, seed: Optional[int] = 42):
        self.iterations = iterations
        self.seed = seed

    def calculate_asset_risk(
        self,
        asset_id: str,
        asset_name: str,
        asset_type: str,
        business_unit: str,
        criticality: str,
        flagged_for_review: bool,
        last_telemetry_updated_at: Optional[datetime],
        vulnerabilities: List[Dict[str, Any]],
        expected_refresh_hours: float = DEFAULT_REFRESH_INTERVAL_HOURS
    ) -> Tuple[AssetRiskResult, np.ndarray]:
        """Calculates FAIR Monte Carlo risk for a single asset.
        
        Returns:
            Tuple of (AssetRiskResult, annual_loss_samples_array)
        """
        rng = np.random.default_rng(self.seed)

        # Check telemetry staleness (PRD FR-5: > 2x expected refresh interval)
        now = datetime.now(timezone.utc)
        stale_telemetry = False
        confidence = "HIGH"

        if last_telemetry_updated_at:
            if last_telemetry_updated_at.tzinfo is None:
                last_telemetry_updated_at = last_telemetry_updated_at.replace(tzinfo=timezone.utc)
            stale_threshold = timedelta(hours=2 * expected_refresh_hours)
            if (now - last_telemetry_updated_at) > stale_threshold:
                stale_telemetry = True
                confidence = "REDUCED_CONFIDENCE"
        else:
            stale_telemetry = True
            confidence = "REDUCED_CONFIDENCE"

        crit_mult = CRITICALITY_MULTIPLIERS.get(criticality.upper(), 1.0)

        if not vulnerabilities:
            # Baseline residual risk for asset with no detected vulnerabilities
            base_tef = 0.1
            base_loss_min = 10000.0 * crit_mult
            base_loss_likely = 50000.0 * crit_mult
            base_loss_max = 200000.0 * crit_mult
            
            events = rng.poisson(lam=base_tef, size=self.iterations)
            annual_losses = np.zeros(self.iterations)
            for i in range(self.iterations):
                if events[i] > 0:
                    samples = rng.triangular(left=base_loss_min, mode=base_loss_likely, right=base_loss_max, size=events[i])
                    annual_losses[i] = np.sum(samples)
        else:
            # Aggregate risk across asset vulnerabilities
            annual_losses = np.zeros(self.iterations)
            for vuln in vulnerabilities:
                cvss = float(vuln.get("cvss_score", 5.0))
                epss = float(vuln.get("epss_score", 0.1) or 0.1)

                # Threat Event Frequency (TEF) scaled by EPSS and CVSS
                tef = (cvss / 10.0) * (1.0 + epss * 2.0)
                
                # Loss Magnitude (LM) scaled by CVSS and Criticality Multiplier
                base_impact = 100000.0 * (cvss / 5.0) ** 2
                loss_min = base_impact * 0.2 * crit_mult
                loss_likely = base_impact * 1.0 * crit_mult
                loss_max = base_impact * 4.0 * crit_mult

                events = rng.poisson(lam=tef, size=self.iterations)
                for i in range(self.iterations):
                    if events[i] > 0:
                        samples = rng.triangular(left=loss_min, mode=loss_likely, right=loss_max, size=events[i])
                        annual_losses[i] += np.sum(samples)

        eal = float(np.mean(annual_losses))
        var_95 = float(np.percentile(annual_losses, 95))

        result = AssetRiskResult(
            asset_id=asset_id,
            asset_name=asset_name,
            asset_type=asset_type,
            business_unit=business_unit,
            criticality=criticality,
            flagged_for_review=flagged_for_review,
            eal_inr=round(eal, 2),
            var_95_inr=round(var_95, 2),
            confidence=confidence,
            computed_at=now,
            stale_telemetry=stale_telemetry,
            vulnerabilities_count=len(vulnerabilities)
        )

        return result, annual_losses

    def run_full_simulation(
        self,
        assets: List[Dict[str, Any]],
        expected_refresh_hours: float = DEFAULT_REFRESH_INTERVAL_HOURS
    ) -> OrgRiskResult:
        """Runs full Monte Carlo simulation across all assets and aggregates to BU & Org levels."""
        now = datetime.now(timezone.utc)
        
        asset_results = []
        asset_loss_samples = []
        bu_groups = {}
        total_vulns = 0

        for asset in assets:
            bu = asset.get("business_unit") or "Default Enterprise"
            vulns = asset.get("vulnerabilities", [])
            total_vulns += len(vulns)

            res, samples = self.calculate_asset_risk(
                asset_id=asset.get("id", "unknown"),
                asset_name=asset.get("name", "Unnamed Asset"),
                asset_type=asset.get("asset_type", "SERVER"),
                business_unit=bu,
                criticality=asset.get("criticality", "HIGH"),
                flagged_for_review=bool(asset.get("flagged_for_review", False)),
                last_telemetry_updated_at=asset.get("updated_at"),
                vulnerabilities=vulns,
                expected_refresh_hours=expected_refresh_hours
            )
            asset_results.append(res)
            asset_loss_samples.append(samples)

            if bu not in bu_groups:
                bu_groups[bu] = []
            bu_groups[bu].append((res, samples))

        # Aggregate Business Unit Risk
        bu_results = []
        for bu_name, group in bu_groups.items():
            bu_samples = np.zeros(self.iterations)
            bu_confidence = "HIGH"
            for res, samples in group:
                bu_samples += samples
                if res.confidence == "REDUCED_CONFIDENCE":
                    bu_confidence = "REDUCED_CONFIDENCE"

            bu_eal = float(np.mean(bu_samples))
            bu_var_95 = float(np.percentile(bu_samples, 95))

            bu_results.append(BusinessUnitRiskResult(
                business_unit=bu_name,
                eal_inr=round(bu_eal, 2),
                var_95_inr=round(bu_var_95, 2),
                confidence=bu_confidence,
                computed_at=now,
                asset_count=len(group)
            ))

        # Aggregate Organization Level Risk
        if asset_loss_samples:
            org_samples = np.sum(np.array(asset_loss_samples), axis=0)
        else:
            org_samples = np.zeros(self.iterations)

        org_eal = float(np.mean(org_samples))
        org_var_95 = float(np.percentile(org_samples, 95))

        org_confidence = "HIGH"
        if any(r.confidence == "REDUCED_CONFIDENCE" for r in asset_results):
            org_confidence = "REDUCED_CONFIDENCE"

        return OrgRiskResult(
            eal_inr=round(org_eal, 2),
            var_95_inr=round(org_var_95, 2),
            rosi=0.0,
            currency="INR",
            confidence=org_confidence,
            computed_at=now,
            total_assets=len(assets),
            total_vulnerabilities=total_vulns,
            business_units=bu_results,
            asset_breakdown=asset_results
        )
