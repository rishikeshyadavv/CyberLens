import os
from typing import List, Optional
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "CyberLens API"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "sqlite:///./cyberlens_dev.db"
    )
    CORS_ORIGINS: List[str] = ["*"]
    
    # Real Datasets Config
    NVD_API_KEY: Optional[str] = os.getenv("NVD_API_KEY", None)
    CISA_KEV_URL: str = "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json"
    EPSS_FEED_URL: str = "https://epss.cyentia.com/epss_scores-current.csv.gz"
    ATTACK_STIX_URL: str = "https://raw.githubusercontent.com/mitre/cti/master/enterprise-attack/enterprise-attack.json"

    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
