import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, DateTime, Text, JSON
from app.database import Base

class Control(Base):
    __tablename__ = "controls"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    category = Column(String, nullable=False, default="GENERAL")
    cost_inr = Column(Float, nullable=False, default=0.0)
    efficacy = Column(Float, nullable=False, default=0.5)  # Risk reduction ratio [0.0 - 1.0]
    status = Column(String, nullable=False, default="PROPOSED") # IMPLEMENTED, PROPOSED, MISSING
    mitre_technique_ids = Column(JSON, nullable=True) # list of MITRE technique IDs e.g. ["T1078", "T1190"]
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
