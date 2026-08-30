import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, JSON, Integer
from app.database import Base


class LedgerEntry(Base):
    """Immutable append-only hash-chained entry for tamper evidence.

    Each entry stores a canonical SHA-256 hash of its own payload plus a hash of
    the previous entry's payload, forming a verifiable chain (PRD Addendum demo:
    audit integrity without a blockchain dependency).
    """

    __tablename__ = "ledger_entries"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    seq = Column(Integer, nullable=False, autoincrement=True, unique=True)
    entry_type = Column(String, nullable=False)
    payload = Column(JSON, nullable=True)
    payload_hash = Column(String, nullable=False)
    previous_hash = Column(String, nullable=True)
    block_hash = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
