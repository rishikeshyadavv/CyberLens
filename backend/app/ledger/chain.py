import hashlib
import json
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.ledger_entry import LedgerEntry


def _canonical_json(payload: Any) -> bytes:
    """Deterministic JSON serialization (sorted keys) so hashing is stable."""
    if payload is None:
        return b"null"
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str).encode("utf-8")


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def get_last_entry(db: Session) -> Optional[LedgerEntry]:
    return (
        db.query(LedgerEntry)
        .order_by(LedgerEntry.seq.desc())
        .first()
    )


def _next_seq(db: Session) -> int:
    from sqlalchemy import func
    max_seq = db.query(func.max(LedgerEntry.seq)).scalar()
    return 0 if max_seq is None else max_seq + 1


def append_entry(db: Session, entry_type: str, payload: Optional[Dict[str, Any]] = None) -> LedgerEntry:
    """Append a new hash-chained entry. Returns the created entry (not yet committed)."""
    db.flush()
    payload_hash = _sha256(_canonical_json(payload))

    last = get_last_entry(db)
    previous_hash = last.block_hash if last else None

    # block = hash of (payload_hash + "|" + previous_hash) to bind chain together
    preimage = f"{payload_hash}|{previous_hash if previous_hash else ''}".encode("utf-8")
    block_hash = _sha256(preimage)

    entry = LedgerEntry(
        seq=_next_seq(db),
        entry_type=entry_type,
        payload=payload,
        payload_hash=payload_hash,
        previous_hash=previous_hash,
        block_hash=block_hash,
        created_at=datetime.now(timezone.utc),
    )
    db.add(entry)
    return entry


def verify_chain(db: Session) -> Dict[str, Any]:
    """Recompute hashes across the whole chain and report integrity per entry."""
    entries = (
        db.query(LedgerEntry)
        .order_by(LedgerEntry.seq.asc())
        .all()
    )

    results: List[Dict[str, Any]] = []
    valid_count = 0
    prev_block_hash: Optional[str] = None
    chain_valid = True

    for entry in entries:
        recomputed_payload_hash = _sha256(_canonical_json(entry.payload))
        recomputed_block = _sha256(
            f"{recomputed_payload_hash}|{prev_block_hash if prev_block_hash else ''}".encode("utf-8")
        )

        valid = (
            recomputed_payload_hash == entry.payload_hash
            and entry.previous_hash == prev_block_hash
            and recomputed_block == entry.block_hash
        )
        if valid:
            valid_count += 1
        else:
            chain_valid = False

        results.append(
            {
                "entry_id": entry.id,
                "entry_type": entry.entry_type,
                "created_at": entry.created_at.isoformat() if entry.created_at else None,
                "valid": valid,
                "payload_hash": entry.payload_hash,
                "previous_hash": entry.previous_hash,
                "block_hash": entry.block_hash,
            }
        )
        prev_block_hash = entry.block_hash

    return {
        "chain_valid": chain_valid,
        "total_entries": len(entries),
        "valid_entries": valid_count,
        "integrity": "INTACT" if chain_valid else "COMPROMISED",
        "entries": results,
    }
