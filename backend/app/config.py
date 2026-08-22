import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "RiskPilot AI"
    ENVIRONMENT: str = "demo"
    DEBUG: bool = True
    DATABASE_URL: str = "sqlite:///./riskpilot.db"
    
    # LLM Settings
    GEMINI_API_KEY: str = ""
    LLM_MODEL: str = "gemini-2.5-flash"
    
    # System info
    SYSTEM_VERSION: str = "1.0.0-sandbox"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

settings = Settings()
