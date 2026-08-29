import json
from pathlib import Path
from typing import Dict, Any, List
from app.ingestion.normalizer import (
    normalize_siem_record,
    normalize_iam_record,
    normalize_edr_record,
    normalize_cspm_record,
    normalize_control_record,
)

class SyntheticTelemetryConnector:
    def __init__(self, fixture_path: Path = None):
        if fixture_path is None:
            fixture_path = Path(__file__).parent.parent / "fixtures" / "synthetic_telemetry.json"
        self.fixture_path = fixture_path

    def load_raw_data(self) -> Dict[str, Any]:
        """Reads raw synthetic JSON fixture."""
        if not self.fixture_path.exists():
            raise FileNotFoundError(f"Synthetic fixture not found at {self.fixture_path}")
        with open(self.fixture_path, "r", encoding="utf-8") as f:
            return json.load(f)

    def get_normalized_records(self):
        """Parses all synthetic records into normalized Pydantic models."""
        raw_data = self.load_raw_data()
        
        assets = []
        vulnerabilities = []
        identities = []
        controls = []

        # SIEM
        for record in raw_data.get("siem_events", []):
            asset, vuln = normalize_siem_record(record)
            assets.append(asset)
            if vuln:
                vulnerabilities.append(vuln)

        # IAM
        for record in raw_data.get("iam_records", []):
            asset, identity = normalize_iam_record(record)
            assets.append(asset)
            identities.append(identity)

        # EDR
        for record in raw_data.get("edr_telemetry", []):
            asset, vuln = normalize_edr_record(record)
            assets.append(asset)
            if vuln:
                vulnerabilities.append(vuln)

        # CSPM
        for record in raw_data.get("cspm_findings", []):
            asset, vuln = normalize_cspm_record(record)
            assets.append(asset)
            if vuln:
                vulnerabilities.append(vuln)

        # Controls
        for record in raw_data.get("controls", []):
            control = normalize_control_record(record)
            controls.append(control)

        return {
            "assets": assets,
            "vulnerabilities": vulnerabilities,
            "identities": identities,
            "controls": controls,
        }
