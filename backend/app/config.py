import json
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "RiskPilot AI"
    ENVIRONMENT: str = "demo"
    DEBUG: bool = False
    DATABASE_URL: str = "sqlite:///./riskpilot.db"

    # CORS & API Protection
    ALLOWED_ORIGINS: str = (
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:5173,http://127.0.0.1:5173,"
        "https://riskpilot-ai-frontend.onrender.com"
    )
    ALLOW_CREDENTIALS: bool = False
    DEMO_WRITE_API_KEY: str = ""
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_SIMULATE_PER_MIN: int = 20
    RATE_LIMIT_CHAT_PER_MIN: int = 30
    RATE_LIMIT_DECISION_PER_MIN: int = 30

    # Database Initialization & Opt-in Demo Seeding
    DB_AUTO_CREATE_TABLES: bool = True
    AUTO_SEED_DEMO_DATA: bool = False

    # LLM Settings
    GEMINI_API_KEY: str = ""
    LLM_MODEL: str = "gemini-2.5-flash"

    # System info
    SYSTEM_VERSION: str = "1.0.0-sandbox"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def allowed_origins_list(self) -> List[str]:
        raw = (self.ALLOWED_ORIGINS or "").strip()
        if not raw:
            return []
        if raw.startswith("["):
            try:
                parsed = json.loads(raw)
                if isinstance(parsed, list):
                    origins = [str(o).strip().rstrip("/") for o in parsed if str(o).strip()]
                else:
                    origins = []
            except json.JSONDecodeError:
                origins = []
        else:
            origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]

        # Never permit wildcard '*' in allow_origins list
        return [o for o in origins if o != "*"]


settings = Settings()
