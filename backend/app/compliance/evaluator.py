import csv
import io
from datetime import datetime, timezone
from typing import Dict, Any, List
from pydantic import BaseModel

from app.compliance.frameworks import FRAMEWORKS_REGISTRY, FrameworkDefinition

# Locked compliance statement (Addendum v2 SS6). Commercial/regulatory overreach guard.
COMPLIANCE_DISCLAIMER = (
    "CyberLens supports evidence collection and control mapping; it does not certify compliance."
)

# Control lifecycle statuses that count as demonstrably in place for compliance mapping.
MAPPING_STATUSES = {"IMPLEMENTED", "ACTIVE"}


class ComplianceRequirementStatus(BaseModel):
    req_id: str
    title: str
    description: str
    category: str
    status: str  # "MAPPED", "PARTIAL_MAPPED", "GAP"
    mapped_controls: List[str]


class ComplianceReport(BaseModel):
    framework_id: str
    framework_name: str
    framework_version: str
    revision_date: str
    total_requirements: int
    mapped_count: int
    partially_mapped_count: int = 0
    gap_count: int
    coverage_percentage: float
    last_updated: datetime
    requirements: List[ComplianceRequirementStatus]
    gaps: List[ComplianceRequirementStatus]
    disclaimer: str = COMPLIANCE_DISCLAIMER


class ComplianceEvaluator:
    def __init__(self, active_controls: List[Dict[str, Any]]):
        self.active_controls = active_controls

    def _collect_controls(self):
        """Categories keyed to (implemented names, proposed names).

        Only IMPLEMENTED/ACTIVE controls satisfy a mapped requirement; proposed-only
        exposure is surfaced as a distinct PARTIAL_MAPPED status so coverage is never
        overstated (FR-15 honesty).
        """
        implemented_by_cat = {}
        proposed_by_cat = {}
        for c in self.active_controls:
            cat = str(c.get("category", "GENERAL")).upper()
            cname = c.get("name", "Unnamed Control")
            status = str(c.get("status", "PROPOSED")).upper()
            bucket = implemented_by_cat if status in MAPPING_STATUSES else proposed_by_cat
            bucket.setdefault(cat, []).append(cname)

        return implemented_by_cat, proposed_by_cat

    def evaluate_framework(self, framework_id: str) -> ComplianceReport:
        """Evaluates compliance coverage for a given framework against active controls.

        Only implemented controls satisfy a requirement; proposed controls surface as
        PARTIAL_MAPPED so the platform never overstates achieved compliance.
        """
        if framework_id not in FRAMEWORKS_REGISTRY:
            raise KeyError(f"Framework '{framework_id}' not found in registry.")

        fw: FrameworkDefinition = FRAMEWORKS_REGISTRY[framework_id]
        now = datetime.now(timezone.utc)

        implemented_by_cat, proposed_by_cat = self._collect_controls()

        evaluated_reqs = []
        gaps = []
        mapped_count = 0
        partially_mapped_count = 0

        for req in fw.requirements:
            matching_cats = [cat.upper() for cat in req.mapped_control_categories]

            implemented_matches = []
            for cat in matching_cats:
                implemented_matches.extend(implemented_by_cat.get(cat, []))

            proposed_only_matches = []
            for cat in matching_cats:
                proposed_only_matches.extend(proposed_by_cat.get(cat, []))

            if implemented_matches:
                status = "MAPPED"
                mapped_count += 1
                controls = implemented_matches
            elif proposed_only_matches:
                status = "PARTIAL_MAPPED"
                partially_mapped_count += 1
                controls = proposed_only_matches
            else:
                status = "GAP"
                controls = []

            req_status = ComplianceRequirementStatus(
                req_id=req.req_id,
                title=req.title,
                description=req.description,
                category=req.category,
                status=status,
                mapped_controls=controls
            )

            if status == "GAP":
                gaps.append(req_status)
            evaluated_reqs.append(req_status)

        total_reqs = len(fw.requirements)
        coverage_pct = round((mapped_count / total_reqs) * 100.0, 2) if total_reqs > 0 else 0.0

        return ComplianceReport(
            framework_id=fw.id,
            framework_name=fw.name,
            framework_version=fw.version,
            revision_date=fw.revision_date,
            total_requirements=total_reqs,
            mapped_count=mapped_count,
            partially_mapped_count=partially_mapped_count,
            gap_count=len(gaps),
            coverage_percentage=coverage_pct,
            last_updated=now,
            requirements=evaluated_reqs,
            gaps=gaps,
            disclaimer=COMPLIANCE_DISCLAIMER
        )

    def generate_csv_evidence(self, report: ComplianceReport) -> str:
        """Exports compliance coverage report as CSV evidence format."""
        output = io.StringIO()
        writer = csv.writer(output)

        # Header metadata
        writer.writerow(["Framework Name", report.framework_name])
        writer.writerow(["Framework Version", report.framework_version])
        writer.writerow(["Revision Date", report.revision_date])
        writer.writerow(["Coverage Percentage", f"{report.coverage_percentage}%"])
        writer.writerow(["Generated At", report.last_updated.isoformat()])
        writer.writerow(["Disclaimer", report.disclaimer])
        writer.writerow([])

        # Table header
        writer.writerow(["Requirement ID", "Title", "Category", "Status", "Mapped Security Controls", "Description"])

        for req in report.requirements:
            controls_str = "; ".join(req.mapped_controls) if req.mapped_controls else "None (GAP)"
            writer.writerow([
                req.req_id,
                req.title,
                req.category,
                req.status,
                controls_str,
                req.description
            ])

        return output.getvalue()
