import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from app.database import Base

class Identity(Base):
    __tablename__ = "identities"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    username = Column(String, nullable=False, index=True)
    email = Column(String, nullable=True)
    role = Column(String, nullable=False, default="USER")
    mfa_enabled = Column(Boolean, default=False, nullable=False)
    privileged = Column(Boolean, default=False, nullable=False)
    associated_asset_id = Column(String, ForeignKey("assets.id", ondelete="SET NULL"), nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
