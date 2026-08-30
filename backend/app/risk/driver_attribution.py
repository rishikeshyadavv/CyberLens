"""Risk-driver attribution using scikit-learn + SHAP (read-only, explainability).

This module explains *why* the pre-computed FAIR EAL values are what they are by
learning a surrogate model over the decomposed FAIR inputs and attributing each
asset's EAL to those inputs per-asset via SHAP. It never computes or invents
financial figures itself — it only explains values already produced by the risk
engine (zero-hallucination requirement, PRD Addendum).

Degrades gracefully to no-attribution if a dependency is missing or the sample
is too small, instead of raising.
"""

import logging
from typing import Any, Dict, List

import numpy as np

from app.risk.fair_engine import AssetRiskResult, CRITICALITY_MULTIPLIERS

logger = logging.getLogger(__name__)

FEATURE_NAMES = [
    "criticality",
    "vulnerabilities_count",
    "threat_event_frequency",
    "vulnerability_likelihood",
    "susceptibility",
    "exposure_factor_composite",
]

DISPLAY_NAMES = {
    "criticality": "Asset criticality",
    "vulnerabilities_count": "Number of vulnerabilities",
    "threat_event_frequency": "Threat event frequency",
    "vulnerability_likelihood": "Vulnerability likelihood (EPSS)",
    "susceptibility": "Susceptibility",
    "exposure_factor_composite": "Exposure factor (composite)",
}


def _feature_vector(asset: AssetRiskResult, idx: int) -> List[float]:
    return [
        CRITICALITY_MULTIPLIERS.get(asset.criticality.upper(), 1.0),
        float(asset.vulnerabilities_count),
        asset.threat_event_frequency,
        asset.vulnerability_likelihood,
        asset.susceptibility,
        asset.exposure_factor_composite,
    ]


def compute_driver_attribution(
    asset_results: List[AssetRiskResult],
    iterations: int = 400,
    seed: int = 42,
) -> Dict[str, Any]:
    """Returns per-asset and global SHAP driver attribution for the pre-computed EALs."""
    empty = {
        "attribution_available": False,
        "global_importance": [],
        "per_asset_importance": [],
        "message": "Attribution unavailable: not enough assets.",
    }
    try:
        import shap
        from sklearn.ensemble import GradientBoostingRegressor
    except Exception as exc:  # pragma: no cover - dependency not installed
        logger.warning("SHAP/scikit-learn unavailable: %s", exc)
        empty["message"] = "Attribution unavailable: ML dependencies not installed."
        return empty

    if not asset_results or len(asset_results) < 3:
        return empty

    X_all = np.array([_feature_vector(a, i) for i, a in enumerate(asset_results)], dtype=float)
    y = np.array([a.eal_inr for a in asset_results], dtype=float)

    if np.nan in y or any(np.isnan(row).any() for row in X_all):
        return {**empty, "message": "Attribution unavailable: non-finite inputs."}

    # Deterministic augmentation to give the surrogate a learnable signal even for
    # a small asset set (seeded; a pure explanation of existing monotone drivers).
    rng = np.random.default_rng(seed)
    X_boot = np.vstack([X_all] + [X_all[rng.integers(0, len(X_all), size=len(X_all))] for _ in range(20)])
    y_boot = np.tile(y, 21)

    model = GradientBoostingRegressor(n_estimators=100, max_depth=3, random_state=seed)
    model.fit(X_boot, y_boot)
    explainer = shap.TreeExplainer(model)
    shap_values = explainer.shap_values(X_boot[: len(asset_results)])

    # Global importance = mean |SHAP| per feature across the real assets.
    mean_abs = np.mean(np.abs(shap_values), axis=0)
    total = mean_abs.sum() or 1.0
    importance = [
        {
            "driver": FEATURE_NAMES[i],
            "label": DISPLAY_NAMES[FEATURE_NAMES[i]],
            "importance": round(float(mean_abs[i]), 4),
            "pct": round(float(mean_abs[i] / total * 100.0), 2),
        }
        for i in range(len(FEATURE_NAMES))
    ]
    importance.sort(key=lambda d: d["importance"], reverse=True)

    per_asset = [
        {
            "asset_id": a.asset_id,
            "asset_name": a.asset_name,
            "eal_inr": a.eal_inr,
            "drivers": [
                {
                    "driver": FEATURE_NAMES[i],
                    "label": DISPLAY_NAMES[FEATURE_NAMES[i]],
                    "shap": round(float(shap_values[ai, i]), 4),
                }
                for i in range(len(FEATURE_NAMES))
            ],
        }
        for ai, a in enumerate(asset_results)
    ]

    return {
        "attribution_available": True,
        "model": "GradientBoostingRegressor + SHAP TreeExplainer",
        "global_importance": importance,
        "per_asset_importance": per_asset,
        "message": "Attribution is a read-only explanation of pre-computed FAIR EAL values.",
    }
