import json
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional
import httpx

from app.config import settings

logger = logging.getLogger(__name__)

class MITREAttackConnector:
    def __init__(self, cache_file_path: Optional[Path] = None):
        if cache_file_path is None:
            cache_file_path = Path(__file__).parent.parent / "fixtures" / "enterprise_attack.json"
        self.cache_file_path = cache_file_path

    def fetch_live_attack_stix(self) -> Dict[str, Any]:
        """Attempts to fetch live MITRE ATT&CK STIX 2.1 JSON bundle."""
        try:
            response = httpx.get(settings.ATTACK_STIX_URL, timeout=12.0)
            if response.status_code == 200:
                data = response.json()
                self._save_cache(data)
                return data
            else:
                logger.warning(f"MITRE ATT&CK STIX endpoint returned status {response.status_code}. Using cache.")
        except Exception as e:
            logger.warning(f"Could not reach live MITRE ATT&CK STIX bundle ({e}). Falling back to cached data.")
        
        return self.load_cached_attack()

    def _save_cache(self, data: Dict[str, Any]):
        """Saves STIX JSON bundle locally."""
        try:
            self.cache_file_path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.cache_file_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
        except Exception as e:
            logger.warning(f"Failed to cache ATT&CK STIX data: {e}")

    def load_cached_attack(self) -> Dict[str, Any]:
        """Loads cached MITRE ATT&CK STIX fixture."""
        if not self.cache_file_path.exists():
            # Sample STIX bundle structure for common enterprise techniques
            return {
                "objects": [
                    {
                        "type": "attack-pattern",
                        "id": "attack-pattern--01a5a90f-90e6-4279-b1d5-bc4404fb852a",
                        "name": "Valid Accounts",
                        "description": "Adversaries may obtain and abuse credentials of existing accounts.",
                        "external_references": [{"source_name": "mitre-attack", "external_id": "T1078"}],
                        "kill_chain_phases": [{"kill_chain_name": "mitre-attack", "phase_name": "defense-evasion"}]
                    },
                    {
                        "type": "attack-pattern",
                        "id": "attack-pattern--232b7f21-ae7b-4abc-b29d-47622998f495",
                        "name": "Exploit Public-Facing Application",
                        "description": "Adversaries may take advantage of a weakness in an Internet-facing computer or program.",
                        "external_references": [{"source_name": "mitre-attack", "external_id": "T1190"}],
                        "kill_chain_phases": [{"kill_chain_name": "mitre-attack", "phase_name": "initial-access"}]
                    },
                    {
                        "type": "attack-pattern",
                        "id": "attack-pattern--43e7dc91-05b2-474c-b9ac-2ed4fe101f4d",
                        "name": "OS Credential Dumping",
                        "description": "Adversaries may attempt to dump credentials to obtain account login.",
                        "external_references": [{"source_name": "mitre-attack", "external_id": "T1003"}],
                        "kill_chain_phases": [{"kill_chain_name": "mitre-attack", "phase_name": "credential-access"}]
                    },
                    {
                        "type": "attack-pattern",
                        "id": "attack-pattern--f4599ea0-495d-486b-a37b-99d821a2267e",
                        "name": "Data Encrypted for Impact",
                        "description": "Adversaries may encrypt data on target systems to interrupt availability.",
                        "external_references": [{"source_name": "mitre-attack", "external_id": "T1486"}],
                        "kill_chain_phases": [{"kill_chain_name": "mitre-attack", "phase_name": "impact"}]
                    }
                ]
            }
        with open(self.cache_file_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def get_normalized_techniques(self, use_live: bool = True) -> List[Dict[str, Any]]:
        """Parses STIX 2.1 JSON bundle and extracts attack-pattern techniques."""
        bundle = self.fetch_live_attack_stix() if use_live else self.load_cached_attack()
        objects = bundle.get("objects", [])
        
        techniques = []
        for obj in objects:
            if obj.get("type") == "attack-pattern":
                ext_refs = obj.get("external_references", [])
                tech_id = None
                for ref in ext_refs:
                    if ref.get("source_name") == "mitre-attack":
                        tech_id = ref.get("external_id")
                        break
                
                if tech_id:
                    phases = obj.get("kill_chain_phases", [])
                    tactic = phases[0].get("phase_name", "general") if phases else "general"
                    techniques.append({
                        "technique_id": tech_id,
                        "name": obj.get("name", "Unnamed Technique"),
                        "tactic": tactic.upper(),
                        "description": obj.get("description", "")
                    })
        return techniques
