import sys
import os

# Ensure backend directory is in python path
backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import logging
from app.database import engine, Base, SessionLocal
import app.models  # Register all models with Base.metadata
from app.ingestion.pipeline import run_ingestion_pipeline

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

def main():
    print("=== CyberLens Telemetry & NVD Ingestion ===")
    
    # Ensure database schema tables are created
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        summary = run_ingestion_pipeline(db, use_live_nvd=False)
        print("\nIngestion Summary:")
        print(f" - Assets Ingested: {summary['assets_ingested']}")
        print(f" - Default Criticality Flagged (Edge Case PRD §6.1): {summary['default_criticality_flagged']}")
        print(f" - Vulnerabilities Ingested: {summary['vulnerabilities_ingested']}")
        print(f" - Controls Ingested: {summary['controls_ingested']}")
        print(f" - Identities Ingested: {summary['identities_ingested']}")
        if summary['failures']:
            print(f" - Failures Logged: {len(summary['failures'])}")
            for fail in summary['failures']:
                print(f"   * Source: {fail['source']} | Reason: {fail['reason']}")
        else:
            print(" - Failures: None")
        print("\nIngestion complete.")
    finally:
        db.close()

if __name__ == "__main__":
    main()
