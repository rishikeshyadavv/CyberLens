import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Text, Enum as SQLEnum
from app.database import Base
import enum

class CriticalityLevel(str, enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"

class AssetType(str, enum.Enum):
    SERVER = "SERVER"
    DATABASE = "DATABASE"
    CLOUD_RESOURCE = "CLOUD_RESOURCE"
    ENDPOINT = "ENDPOINT"
    IDENTITY_PROVIDER = "IDENTITY_PROVIDER"
    NETWORK_DEVICE = "NETWORK_DEVICE"

class Asset(Base):
    __tablename__ = "assets"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False, index=True)
    asset_type = Column(String, nullable=False, default=AssetType.SERVER.value)
    criticality = Column(String, nullable=False, default=CriticalityLevel.HIGH.value)
    
    # Edge case PRD §6.1 flag
    flagged_for_review = Column(Boolean, default=False, nullable=False)
    review_reason = Column(Text, nullable=True)
    
    owner = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    hostname = Column(String, nullable=True)
    cloud_id = Column(String, nullable=True)
    
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
