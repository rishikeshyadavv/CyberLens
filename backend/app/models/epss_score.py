from datetime import date
from sqlalchemy import Column, String, Float, Date
from app.database import Base

class EPSSScore(Base):
    __tablename__ = "epss_scores"

    cve_id = Column(String, primary_key=True, index=True)
    score_date = Column(Date, primary_key=True, default=date.today)
    epss_score = Column(Float, nullable=False, default=0.0)
    percentile = Column(Float, nullable=False, default=0.0)
