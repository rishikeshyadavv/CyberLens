import json
import logging
import httpx
from pathlib import Path
from typing import List, Dict, Any
from app.schemas.vulnerability import VulnerabilityCreate
from app.ingestion.normalizer import normalize_nvd_cve_item

logger = logging.getLogger(__name__)

NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0"

class NVDConnector:
    def __init__(self, sample_fixture_path: Path = None):
        if sample_fixture_path is None:
            sample_fixture_path = Path(__file__).parent.parent / "fixtures" / "nvd_sample.json"
        self.sample_fixture_path = sample_fixture_path

    def fetch_live_nvd_feed(self, results_per_page: int = 5) -> List[Dict[str, Any]]:
        """Attempts to fetch live NVD CVE feed via HTTP REST API."""
        try:
            params = {"resultsPerPage": results_per_page}
            response = httpx.get(NVD_API_URL, params=params, timeout=5.0)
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

    def get_normalized_vulnerabilities(self, use_live: bool = True) -> List[VulnerabilityCreate]:
        """Fetches and normalizes NVD CVE vulnerabilities."""
        raw_items = self.fetch_live_nvd_feed() if use_live else self.load_sample_fixture()
        return [normalize_nvd_cve_item(item) for item in raw_items]
