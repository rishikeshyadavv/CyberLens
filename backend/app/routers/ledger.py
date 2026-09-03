from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.ledger import chain
from app.models.ledger_entry import LedgerEntry

router = APIRouter(prefix="/ledger", tags=["Tamper-Evidence Ledger"])


class LedgerAppendRequest(BaseModel):
    entry_type: str
    payload: Optional[Dict[str, Any]] = None


class LedgerEntryOut(BaseModel):
    entry_id: str
    entry_type: str
    created_at: Optional[str] = None
    payload_hash: str
    previous_hash: Optional[str] = None
    block_hash: str


class LedgerAppendResponse(BaseModel):
    entry: LedgerEntryOut
    total_entries: int


class LedgerVerifyResponse(BaseModel):
    chain_valid: bool
    total_entries: int
    valid_entries: int
    integrity: str
    entries: List[Dict[str, Any]]


@router.post("", response_model=LedgerAppendResponse, status_code=status.HTTP_201_CREATED)
def append_ledger_entry(
    req: LedgerAppendRequest,
    db: Session = Depends(get_db),
):
    """Appends a hash-chained, tamper-evident entry to the ledger."""
    if not req.entry_type or not req.entry_type.strip():
        raise HTTPException(status_code=422, detail="entry_type must be a non-empty string")
    entry = chain.append_entry(db, entry_type=req.entry_type.strip(), payload=req.payload)
    db.commit()
    db.refresh(entry)
    total = db.query(type(entry)).count()
    return {
        "entry": {
            "entry_id": entry.id,
            "entry_type": entry.entry_type,
            "created_at": entry.created_at.isoformat() if entry.created_at else None,
            "payload_hash": entry.payload_hash,
            "previous_hash": entry.previous_hash,
            "block_hash": entry.block_hash,
        },
        "total_entries": total,
    }


@router.get("/verify", response_model=LedgerVerifyResponse)
@router.get("/verify-integrity", response_model=LedgerVerifyResponse)
def verify_ledger(db: Session = Depends(get_db)):
    """Recomputes the chain and reports whether any entry has been tampered with."""
    return chain.verify_chain(db)


@router.get("/entries", response_model=List[LedgerEntryOut])
def list_ledger_entries(db: Session = Depends(get_db)):
    """Returns all ledger entries in chain order."""
    entries = (
        db.query(LedgerEntry)
        .order_by(LedgerEntry.seq.asc())
        .all()
    )
    return [
        {
            "entry_id": e.id,
            "entry_type": e.entry_type,
            "created_at": e.created_at.isoformat() if e.created_at else None,
            "payload_hash": e.payload_hash,
            "previous_hash": e.previous_hash,
            "block_hash": e.block_hash,
        }
        for e in entries
    ]
