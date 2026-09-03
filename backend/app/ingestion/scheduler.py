import logging
from apscheduler.schedulers.background import BackgroundScheduler
from app.database import SessionLocal
from app.ingestion.pipeline import run_ingestion_pipeline

logger = logging.getLogger(__name__)

_scheduler: BackgroundScheduler = None

def scheduled_ingestion_job():
    """Periodic background job for refreshing real KEV, EPSS, and NVD feeds."""
    logger.info("Starting scheduled daily telemetry & threat intelligence ingestion...")
    db = SessionLocal()
    try:
        summary = run_ingestion_pipeline(db, use_live_nvd=True)
        logger.info(f"Scheduled ingestion completed successfully: {summary}")
    except Exception as e:
        logger.error(f"Scheduled ingestion encountered an error: {e}")
    finally:
        db.close()

def start_ingestion_scheduler():
    """Initializes and starts APScheduler background jobs."""
    global _scheduler
    if _scheduler is None or not _scheduler.running:
        _scheduler = BackgroundScheduler()
        # Schedule daily refresh job every 24 hours
        _scheduler.add_job(
            scheduled_ingestion_job,
            trigger="interval",
            hours=24,
            id="daily_telemetry_refresh",
            replace_existing=True
        )
        _scheduler.start()
        logger.info("APScheduler telemetry refresh service started (interval: 24h).")

def stop_ingestion_scheduler():
    """Gracefully shuts down APScheduler."""
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown()
        logger.info("APScheduler telemetry refresh service shut down.")
