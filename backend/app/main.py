from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import Base, engine
from app.routers import ingestion, risk, optimization, compliance, query, ledger, report, demo
import app.models  # noqa: F401  (registers all models on Base.metadata)

from app.ingestion.scheduler import start_ingestion_scheduler, stop_ingestion_scheduler

logger = logging.getLogger("cyberlens")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup so the app works without a manual migration step.
    try:
        Base.metadata.create_all(bind=engine)
        start_ingestion_scheduler()
    except Exception:
        logger.exception("create_all / scheduler start failed; continuing startup.")
    yield
    stop_ingestion_scheduler()


app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="CyberLens - Quantitative Cyber Risk Quantification & Budget Optimization Engine",
    lifespan=lifespan,
)

# Enable CORS for local dev / frontend (configurable via settings / .env)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Root health check endpoint as specified in AGENTS.md and PRD
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "database": {
            "dialect": engine.url.drivername,
            "host": engine.url.host or "local_embedded (sqlite)",
            "database": engine.url.database,
            "active_url_masked": engine.url.render_as_string(hide_password=True),
        }
    }

# Include domain routers under API v1 prefix
app.include_router(ingestion.router, prefix=settings.API_V1_STR)
app.include_router(risk.router, prefix=settings.API_V1_STR)
app.include_router(optimization.router, prefix=settings.API_V1_STR)
app.include_router(compliance.router, prefix=settings.API_V1_STR)
app.include_router(query.router, prefix=settings.API_V1_STR)
app.include_router(ledger.router, prefix=settings.API_V1_STR)
app.include_router(report.router, prefix=settings.API_V1_STR)
app.include_router(demo.router, prefix=settings.API_V1_STR)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
