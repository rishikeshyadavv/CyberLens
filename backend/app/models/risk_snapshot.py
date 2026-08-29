import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Integer, JSON
from app.database import Base

class RiskSnapshot(Base):
    __tablename__ = "risk_snapshots"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    eal_inr = Column(Float, nullable=False, default=0.0)
    var_95_inr = Column(Float, nullable=False, default=0.0)
    rosi = Column(Float, nullable=True, default=0.0)
    currency = Column(String, nullable=False, default="INR")
    confidence = Column(String, nullable=False, default="HIGH")
    total_assets = Column(Integer, default=0)
    total_vulnerabilities = Column(Integer, default=0)
    
    # Detailed JSON breakdowns per BU and per Asset
    business_units = Column(JSON, nullable=True)
    asset_breakdown = Column(JSON, nullable=True)
    
    computed_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
