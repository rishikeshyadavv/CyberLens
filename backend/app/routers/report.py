from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.report.pdf_report import generate_report_pdf

router = APIRouter(prefix="/report", tags=["Report"])


@router.get("/pdf")
def download_pdf_report(
    budget_inr: float = Query(10000000.0, ge=0.0),
    db: Session = Depends(get_db),
):
    """Generates and downloads the executive PDF report summarising pre-computed
    risk, compliance and optimization figures (Addendum demo). Read-only."""
    pdf_bytes = generate_report_pdf(db, budget_inr=budget_inr)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=cyberlens_risk_report.pdf"},
    )
