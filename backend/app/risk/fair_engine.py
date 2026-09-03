import numpy as np
from hashlib import sha256
from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional, Tuple
from pydantic import BaseModel, Field

from app.risk.risk_calibration import KEV_TEF_MULTIPLIER, CVSS_WEIGHT, EPSS_WEIGHT, get_industry_priors

CRITICALITY_MULTIPLIERS = {
    "CRITICAL": 3.5,
    "HIGH": 2.0,
    "MEDIUM": 1.0,
    "LOW": 0.4
}

DEFAULT_REFRESH_INTERVAL_HOURS = 24.0

DEFAULT_EXPOSURE_WEIGHTS = {
    "data_sensitivity": 0.30,
    "internet_exposure": 0.25,
    "exploit_maturity": 0.20,
    "privilege_required": 0.10,
    "monitoring_segmentation": 0.15
}


def _normalise_criticality(criticality: Optional[str]) -> str:
    """Defensively normalises an asset criticality, defaulting to a conservative HIGH
    when missing (PRD SS6.1). Never raises on a None value."""
    if not criticality or not str(criticality).strip():
        return "HIGH"
    return str(criticality).upper()


def _derived_seed(seed: Optional[int], asset_id: str, salt: str) -> Optional[int]:
    """Derives a deterministic, per-asset seed from the master seed so that each asset
    draws its own independent Monte-Carlo stream while remaining fully reproducible."""
    if seed is None:
        return None
    digest = sha256(f"{seed}:{asset_id}:{salt}".encode("utf-8")).hexdigest()
    return int(digest[:16], 16) % (2**32)


class ExposureFactor(BaseModel):
    """Composite exposure factor decomposed into 5 weighted sub-factors (Addendum v2 SS3.2)."""
    data_sensitivity: float = Field(default=0.30, ge=0.0, le=1.0)
    internet_exposure: float = Field(default=0.25, ge=0.0, le=1.0)
    exploit_maturity: float = Field(default=0.20, ge=0.0, le=1.0)
    privilege_required: float = Field(default=0.10, ge=0.0, le=1.0)
    monitoring_segmentation: float = Field(default=0.15, ge=0.0, le=1.0)

    @property
    def composite(self) -> float:
        return (0.30 * self.data_sensitivity +
                0.25 * self.internet_exposure +
                0.20 * self.exploit_maturity +
                0.10 * self.privilege_required +
                0.15 * self.monitoring_segmentation)


class AssetRiskResult(BaseModel):
    asset_id: str
    asset_name: str
    asset_type: str
    business_unit: str
    criticality: str
    flagged_for_review: bool
    eal_inr: float
    var_5_inr: float = 0.0
    var_95_inr: float
    confidence: str
    computed_at: datetime
    stale_telemetry: bool = False
    vulnerabilities_count: int = 0
    kev_vulnerabilities_count: int = 0
    # Decomposed FAIR inputs surfaced for transparency
    threat_event_frequency: float = 0.0
    vulnerability_likelihood: float = 0.0
    susceptibility: float = 0.0
    single_loss_expectancy_inr: float = 0.0
    exposure_factor_composite: float = 0.0
    exposure_factor_weights: Dict[str, float] = Field(default_factory=lambda: dict(DEFAULT_EXPOSURE_WEIGHTS))


class BusinessUnitRiskResult(BaseModel):
    business_unit: str
    eal_inr: float
    var_5_inr: float = 0.0
    var_95_inr: float
    confidence: str
    computed_at: datetime
    asset_count: int


class OrgRiskResult(BaseModel):
    eal_inr: float
    var_5_inr: float = 0.0
    var_95_inr: float
    rosi: Optional[float] = None
    currency: str = "INR"
    confidence: str
    computed_at: datetime
    total_assets: int
    total_vulnerabilities: int
    kev_vulnerabilities_total: int = 0
    business_units: List[BusinessUnitRiskResult]
    asset_breakdown: List[AssetRiskResult]


class FAIRMonteCarloEngine:
    def __init__(self, iterations: int = 10000, seed: Optional[int] = 42, industry: str = "BFSI"):
        if iterations < 1:
            raise ValueError("iterations must be >= 1")
        self.iterations = iterations
        self.seed = seed
        self.industry = industry
        self.industry_priors = get_industry_priors(industry)

    @staticmethod
    def _exposure_factor_from_asset(asset: Dict[str, Any]) -> ExposureFactor:
        ef = asset.get("exposure_factor") or {}
        return ExposureFactor(
            data_sensitivity=float(ef.get("data_sensitivity", DEFAULT_EXPOSURE_WEIGHTS["data_sensitivity"])),
            internet_exposure=float(ef.get("internet_exposure", DEFAULT_EXPOSURE_WEIGHTS["internet_exposure"])),
            exploit_maturity=float(ef.get("exploit_maturity", DEFAULT_EXPOSURE_WEIGHTS["exploit_maturity"])),
            privilege_required=float(ef.get("privilege_required", DEFAULT_EXPOSURE_WEIGHTS["privilege_required"])),
            monitoring_segmentation=float(ef.get("monitoring_segmentation", DEFAULT_EXPOSURE_WEIGHTS["monitoring_segmentation"])),
        )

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
        expected_refresh_hours: float = DEFAULT_REFRESH_INTERVAL_HOURS,
        asset_index: int = 0,
        exposure_factor: Optional[ExposureFactor] = None
    ) -> Tuple[AssetRiskResult, np.ndarray]:
        """Calculates FAIR Monte Carlo risk informed by real KEV, EPSS & DBIR calibration figures."""
        crit = _normalise_criticality(criticality)
        rng_seed = _derived_seed(self.seed, asset_id or f"asset-{asset_index}", "fair-mc")
        rng = np.random.default_rng(rng_seed) if rng_seed is not None else np.random.default_rng()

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

        crit_mult = CRITICALITY_MULTIPLIERS.get(crit, 1.0)
        ef = exposure_factor or self._exposure_factor_from_asset({})
        ef_composite = ef.composite

        kev_count = 0
        if not vulnerabilities:
            base_tef = 0.1 * float(self.industry_priors.get("annual_breach_probability", 0.35))
            base_loss_min = float(self.industry_priors.get("base_loss_min_inr", 2500000.0)) * 0.01 * crit_mult
            base_loss_likely = float(self.industry_priors.get("base_loss_likely_inr", 12500000.0)) * 0.01 * crit_mult
            base_loss_max = float(self.industry_priors.get("base_loss_max_inr", 48000000.0)) * 0.01 * crit_mult

            events = rng.poisson(lam=base_tef, size=self.iterations)
            annual_losses = self._vectorised_loss(events, base_loss_min, base_loss_likely, base_loss_max, rng)
            tef_reported = base_tef
            vuln_likelihood = 1.0
            susceptibility = ef_composite
            sle = base_loss_likely
        else:
            annual_losses = np.zeros(self.iterations)
            tef_total = 0.0
            max_sle = 0.0
            vuln_l_sum = 0.0

            for vuln in vulnerabilities:
                cvss = float(vuln.get("cvss_score", 5.0) or 5.0)
                epss = float(vuln.get("epss_score", 0.1) or 0.1)
                is_kev = bool(vuln.get("is_kev", False))

                if is_kev:
                    kev_count += 1

                # Real threat event frequency boosted by CISA KEV status
                base_tef = (cvss / 10.0) * 12.0
                tef = base_tef * (KEV_TEF_MULTIPLIER if is_kev else 1.0)

                # Real vulnerability likelihood blended from CVSS & EPSS
                vuln_likelihood = min(1.0, CVSS_WEIGHT * (cvss / 10.0) + EPSS_WEIGHT * epss)
                vuln_l_sum += vuln_likelihood
                susceptibility = ef_composite

                occurrence_rate = tef * vuln_likelihood * susceptibility

                # Loss magnitude calibrated against DBIR/IBM industry figures
                avg_rec_cost = float(self.industry_priors.get("avg_cost_per_record_inr", 15400.0))
                base_impact = avg_rec_cost * 10.0 * (cvss / 5.0) ** 2
                sle_vuln = base_impact * crit_mult
                
                loss_min = sle_vuln * 0.2
                loss_likely = sle_vuln * 1.0
                loss_max = sle_vuln * 4.0

                events = rng.poisson(lam=occurrence_rate, size=self.iterations)
                annual_losses += self._vectorised_loss(events, loss_min, loss_likely, loss_max, rng)

                tef_total += tef
                max_sle = max(max_sle, sle_vuln)

            tef_reported = tef_total
            vuln_likelihood = round(vuln_l_sum / len(vulnerabilities), 4)
            susceptibility = ef_composite
            sle = max_sle

        eal = float(np.mean(annual_losses))
        var_5 = float(np.percentile(annual_losses, 5))
        var_95 = float(np.percentile(annual_losses, 95))

        result = AssetRiskResult(
            asset_id=asset_id,
            asset_name=asset_name,
            asset_type=asset_type,
            business_unit=business_unit,
            criticality=crit,
            flagged_for_review=flagged_for_review,
            eal_inr=round(eal, 2),
            var_5_inr=round(var_5, 2),
            var_95_inr=round(var_95, 2),
            confidence=confidence,
            computed_at=now,
            stale_telemetry=stale_telemetry,
            vulnerabilities_count=len(vulnerabilities),
            kev_vulnerabilities_count=kev_count,
            threat_event_frequency=round(tef_reported, 4),
            vulnerability_likelihood=round(vuln_likelihood, 4),
            susceptibility=round(susceptibility, 4),
            single_loss_expectancy_inr=round(sle, 2),
            exposure_factor_composite=round(ef_composite, 4),
            exposure_factor_weights=ef.model_dump()
        )

        return result, annual_losses

    @staticmethod
    def _vectorised_loss(events: np.ndarray, loss_min: float, loss_likely: float,
                          loss_max: float, rng) -> np.ndarray:
        total_events = int(events.sum())
        if total_events == 0:
            return np.zeros(events.shape[0])

        losses = rng.triangular(loss_min, loss_likely, loss_max, size=total_events)
        it_idx = np.repeat(np.arange(events.shape[0], dtype=np.int64), events.astype(np.int64))
        return np.bincount(it_idx, weights=losses, minlength=events.shape[0]).astype(np.float64)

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
        total_kevs = 0

        for idx, asset in enumerate(assets):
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
                expected_refresh_hours=expected_refresh_hours,
                asset_index=idx,
                exposure_factor=self._exposure_factor_from_asset(asset)
            )
            total_kevs += res.kev_vulnerabilities_count
            asset_results.append(res)
            asset_loss_samples.append(samples)

            if bu not in bu_groups:
                bu_groups[bu] = []
            bu_groups[bu].append((res, samples))

        # Aggregate Business Unit Risk
        bu_results = []
        for bu_name, group in bu_groups.items():
            bu_confidence = "HIGH"
            bu_samples = np.zeros(self.iterations)
            for res, samples in group:
                bu_samples += samples
                if res.confidence == "REDUCED_CONFIDENCE":
                    bu_confidence = "REDUCED_CONFIDENCE"

            bu_results.append(BusinessUnitRiskResult(
                business_unit=bu_name,
                eal_inr=round(float(np.mean(bu_samples)), 2),
                var_5_inr=round(float(np.percentile(bu_samples, 5)), 2),
                var_95_inr=round(float(np.percentile(bu_samples, 95)), 2),
                confidence=bu_confidence,
                computed_at=now,
                asset_count=len(group)
            ))

        # Aggregate Organization Level Risk
        if asset_loss_samples:
            org_samples = np.sum(np.array(asset_loss_samples), axis=0)
        else:
            org_samples = np.zeros(self.iterations)

        org_confidence = "HIGH"
        if any(r.confidence == "REDUCED_CONFIDENCE" for r in asset_results):
            org_confidence = "REDUCED_CONFIDENCE"

        return OrgRiskResult(
            eal_inr=round(float(np.mean(org_samples)), 2),
            var_5_inr=round(float(np.percentile(org_samples, 5)), 2),
            var_95_inr=round(float(np.percentile(org_samples, 95)), 2),
            rosi=0.0,
            currency="INR",
            confidence=org_confidence,
            computed_at=now,
            total_assets=len(assets),
            total_vulnerabilities=total_vulns,
            kev_vulnerabilities_total=total_kevs,
            business_units=bu_results,
            asset_breakdown=asset_results
        )
