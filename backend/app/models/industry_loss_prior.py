from sqlalchemy import Column, String, Float, Integer
from app.database import Base

class IndustryLossPrior(Base):
    __tablename__ = "industry_loss_priors"

    industry = Column(String, primary_key=True, index=True)
    attack_pattern = Column(String, primary_key=True, default="GENERAL")
    frequency_pct = Column(Float, nullable=False, default=0.35)
    avg_cost_per_record = Column(Float, nullable=True, default=15000.0)
    source = Column(String, nullable=False, default="DBIR/IBM")
    source_year = Column(Integer, nullable=False, default=2024)
