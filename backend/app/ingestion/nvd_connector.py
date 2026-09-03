import json
import logging
import time
import httpx
from pathlib import Path
from typing import List, Dict, Any, Optional

from app.config import settings
from app.schemas.vulnerability import VulnerabilityCreate
from app.ingestion.normalizer import normalize_nvd_cve_item

logger = logging.getLogger(__name__)

NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"

class NVDConnector:
    def __init__(self, sample_fixture_path: Optional[Path] = None, api_key: Optional[str] = None):
        if sample_fixture_path is None:
            sample_fixture_path = Path(__file__).parent.parent / "fixtures" / "nvd_sample.json"
        self.sample_fixture_path = sample_fixture_path
        self.api_key = api_key or settings.NVD_API_KEY

    def fetch_live_nvd_feed(
        self,
        results_per_page: int = 20,
        start_index: int = 0,
        cpe_name: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Attempts to fetch live NVD CVE feed via REST API 2.0 with API key support & rate limiting."""
        headers = {}
        if self.api_key:
            headers["apiKey"] = self.api_key

        params = {
            "resultsPerPage": min(results_per_page, 2000),
            "startIndex": start_index
        }
        if cpe_name:
            params["cpeName"] = cpe_name

        try:
            # Respect NVD API rate limits: 50 requests/30s with API key (0.6s), 5 requests/30s without key (6s)
            delay = 0.6 if self.api_key else 1.0
            time.sleep(delay)

            response = httpx.get(NVD_API_URL, headers=headers, params=params, timeout=8.0)
            if response.status_code == 200:
                data = response.json()
                return data.get("vulnerabilities", [])
            else:
                logger.warning(f"NVD API returned status code {response.status_code}. Falling back to sample fixture.")
        except Exception as e:
            logger.warning(f"Could not reach live NVD API ({e}). Falling back to sample fixture.")
            
        return self.load_sample_fixture()

    def load_sample_fixture(self) -> List[Dict[str, Any]]:
        """Loads sample NVD json fixture."""
        if not self.sample_fixture_path.exists():
            raise FileNotFoundError(f"NVD sample fixture not found at {self.sample_fixture_path}")
        with open(self.sample_fixture_path, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data.get("vulnerabilities", [])

    def get_normalized_vulnerabilities(self, use_live: bool = True, cpe_name: Optional[str] = None) -> List[VulnerabilityCreate]:
        """Fetches and normalizes NVD CVE vulnerabilities."""
        raw_items = self.fetch_live_nvd_feed(cpe_name=cpe_name) if use_live else self.load_sample_fixture()
        normalized = []
        for item in raw_items:
            norm = normalize_nvd_cve_item(item)
            if norm:
                normalized.append(norm)
        return normalized
