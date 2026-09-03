import json
import logging
from pathlib import Path
from typing import Dict, Any, Optional
import httpx

from app.config import settings

logger = logging.getLogger(__name__)

class CISA_KEV_Connector:
    def __init__(self, cache_file_path: Optional[Path] = None):
        if cache_file_path is None:
            cache_file_path = Path(__file__).parent.parent / "fixtures" / "cisa_kev.json"
        self.cache_file_path = cache_file_path

    def fetch_live_kev_feed(self) -> Dict[str, Any]:
        """Attempts to fetch live CISA KEV JSON catalog."""
        try:
            response = httpx.get(settings.CISA_KEV_URL, timeout=8.0)
            if response.status_code == 200:
                data = response.json()
                self._save_cache(data)
                return data
            else:
                logger.warning(f"CISA KEV API returned status code {response.status_code}. Using cache/sample.")
        except Exception as e:
            logger.warning(f"Could not reach live CISA KEV feed ({e}). Falling back to cached data.")
        
        return self.load_cached_kev()

    def _save_cache(self, data: Dict[str, Any]):
        """Saves KEV JSON data locally for offline resiliency."""
        try:
            self.cache_file_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.cache_file_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            logger.warning(f"Failed to cache CISA KEV data: {e}")

    def load_cached_kev(self) -> Dict[str, Any]:
        """Loads cached CISA KEV JSON fixture."""
        if not self.cache_file_path.exists():
            # Return sample structure if cache missing
            return {
                "title": "CISA Known Exploited Vulnerabilities Catalog (Sample Fallback)",
                "vulnerabilities": [
                    {
                        "cveID": "CVE-2023-34362",
                        "vendorProject": "Progress",
                        "product": "MOVEit Transfer",
                        "vulnerabilityName": "Progress MOVEit Transfer SQL Injection Vulnerability",
                        "dateAdded": "2023-06-02",
                        "shortDescription": "Progress MOVEit Transfer contains a SQL injection vulnerability that could allow an unauthenticated attacker to gain unauthorized access."
                    },
                    {
                        "cveID": "CVE-2021-44228",
                        "vendorProject": "Apache",
                        "product": "Log4j",
                        "vulnerabilityName": "Apache Log4j2 Remote Code Execution",
                        "dateAdded": "2021-12-10",
                        "shortDescription": "Apache Log4j2 JNDI features do not protect against attacker controlled LDAP."
                    },
                    {
                        "cveID": "CVE-2024-21887",
                        "vendorProject": "Ivanti",
                        "product": "Connect Secure",
                        "vulnerabilityName": "Ivanti Connect Secure Command Injection Vulnerability",
                        "dateAdded": "2024-01-10",
                        "shortDescription": "Ivanti Connect Secure web component allows command injection."
                    }
                ]
            }
        with open(self.cache_file_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def get_kev_lookup(self, use_live: bool = True) -> Dict[str, Dict[str, Any]]:
        """Returns a lookup dictionary mapping CVE ID -> KEV entry details."""
        catalog = self.fetch_live_kev_feed() if use_live else self.load_cached_kev()
        vulns = catalog.get("vulnerabilities", [])
        
        lookup = {}
        for item in vulns:
            cve_id = item.get("cveID")
            if cve_id:
                lookup[cve_id] = {
                    "is_kev": True,
                    "cve_id": cve_id,
                    "vulnerability_name": item.get("vulnerabilityName", ""),
                    "date_added": item.get("dateAdded", None),
                    "short_description": item.get("shortDescription", ""),
                    "vendor_project": item.get("vendorProject", ""),
                    "product": item.get("product", "")
                }
        return lookup
