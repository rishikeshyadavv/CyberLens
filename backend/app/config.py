import os
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "CyberLens API"
    VERSION: str = "0.1.0"
    API_V1_STR: str = "/api/v1"
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", "postgresql://cyberlens:cyberlens@localhost:5432/cyberlens_db"
    )

    model_config = SettingsConfigDict(case_sensitive=True)


settings = Settings()
