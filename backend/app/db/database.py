from sqlalchemy import create_engine, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import declarative_base, sessionmaker

from app.config import settings


def normalize_database_url(database_url: str) -> str:
    """Normalize legacy postgres:// URLs (e.g. Render/Heroku) to postgresql:// for SQLAlchemy 2.0."""
    url = (database_url or "").strip()
    if url.startswith("postgres://"):
        return "postgresql://" + url[len("postgres://"):]
    return url or "sqlite:///./riskpilot.db"


DATABASE_URL = normalize_database_url(settings.DATABASE_URL)
IS_SQLITE = DATABASE_URL.startswith("sqlite")

connect_args = {"check_same_thread": False} if IS_SQLITE else {"connect_timeout": 10}
engine_kwargs = {
    "connect_args": connect_args,
    "echo": False,
    "pool_pre_ping": True,
}
if not IS_SQLITE:
    engine_kwargs["pool_recycle"] = 300

engine = create_engine(DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_health() -> bool:
    """Verify database connectivity without exposing connection strings or credentials."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError as exc:
        print(f"[Database] Health check failed ({type(exc).__name__}).")
        return False
    except Exception as exc:
        print(f"[Database] Unexpected health check error ({type(exc).__name__}).")
        return False
