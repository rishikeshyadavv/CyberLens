import csv
import io
from datetime import datetime, timezone
from typing import Dict, Any, List
from pydantic import BaseModel

from app.compliance.frameworks import FRAMEWORKS_REGISTRY, FrameworkDefinition

class ComplianceRequirementStatus(BaseModel):
    req_id: str
    title: str
    description: str
    category: str
    status: str  # "MAPPED", "GAP"
    mapped_controls: List[str]

class ComplianceReport(BaseModel):
    framework_id: str
    framework_name: str
    framework_version: str
    revision_date: str
    total_requirements: int
    mapped_count: int
    gap_count: int
    coverage_percentage: float
    last_updated: datetime
    requirements: List[ComplianceRequirementStatus]
    gaps: List[ComplianceRequirementStatus]

class ComplianceEvaluator:
    def __init__(self, active_controls: List[Dict[str, Any]]):
        self.active_controls = active_controls

    def evaluate_framework(self, framework_id: str) -> ComplianceReport:
        """Evaluates compliance coverage for a given framework against active controls."""
        if framework_id not in FRAMEWORKS_REGISTRY:
            raise KeyError(f"Framework '{framework_id}' not found in registry.")

        fw: FrameworkDefinition = FRAMEWORKS_REGISTRY[framework_id]
        now = datetime.now(timezone.utc)

        # Map active control categories
        control_categories_present = set()
        control_names_by_category = {}

        for c in self.active_controls:
            cat = c.get("category", "GENERAL").upper()
            cname = c.get("name", "Unnamed Control")
            control_categories_present.add(cat)
            if cat not in control_names_by_category:
                control_names_by_category[cat] = []
            control_names_by_category[cat].append(cname)

        evaluated_reqs = []
        gaps = []
        mapped_count = 0

        for req in fw.requirements:
            # Check if any mapped category matches active controls
            matching_cats = [cat.upper() for cat in req.mapped_control_categories]
            matched_controls = []
            for cat in matching_cats:
                if cat in control_names_by_category:
                    matched_controls.extend(control_names_by_category[cat])

            if matched_controls:
                req_status = ComplianceRequirementStatus(
                    req_id=req.req_id,
                    title=req.title,
                    description=req.description,
                    category=req.category,
                    status="MAPPED",
                    mapped_controls=matched_controls
                )
                mapped_count += 1
            else:
                req_status = ComplianceRequirementStatus(
                    req_id=req.req_id,
                    title=req.title,
                    description=req.description,
                    category=req.category,
                    status="GAP",
                    mapped_controls=[]
                )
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
            gap_count=len(gaps),
            coverage_percentage=coverage_pct,
            last_updated=now,
            requirements=evaluated_reqs,
            gaps=gaps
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
