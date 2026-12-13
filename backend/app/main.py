from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.config import settings
from app.db.database import Base, SessionLocal, check_database_health, engine
from app.db.seed import seed_demo_data_if_empty
from app.routers import (
    audit_logs,
    dashboard,
    investigations,
    model_evaluation,
    review_queue,
    simulation,
    transactions,
)


def ensure_tables_created() -> None:
    if not settings.DB_AUTO_CREATE_TABLES:
        return
    try:
        Base.metadata.create_all(bind=engine)
    except SQLAlchemyError as exc:
        print(f"[Database] Table creation deferred ({type(exc).__name__}).")


# Ensure tables exist safely on module load (supports TestClient without lifespan context)
ensure_tables_created()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Ensure schema exists and optionally seed clearly labeled demo data only if empty
    ensure_tables_created()
    if settings.AUTO_SEED_DEMO_DATA:
        try:
            db = SessionLocal()
            try:
                result = seed_demo_data_if_empty(db, num_transactions=40)
                if result.get("seeded"):
                    print(f"[Startup] Seeded {result['transactions']} clearly labeled demo records.")
            finally:
                db.close()
        except SQLAlchemyError as exc:
            print(f"[Startup] Demo seed skipped ({type(exc).__name__}).")
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Autonomous AI Agent for Real-Time Payment Risk & Fraud Investigation",
    version=settings.SYSTEM_VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configure explicit CORS allowlist (never credentialed wildcard)
allowed_origins = settings.allowed_origins_list
allow_credentials = bool(settings.ALLOW_CREDENTIALS and allowed_origins and "*" not in allowed_origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=allow_credentials,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-API-Key"],
    expose_headers=["X-Total-Count"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


# Include API Routers
app.include_router(dashboard.router)
app.include_router(transactions.router)
app.include_router(investigations.router)
app.include_router(simulation.router)
app.include_router(review_queue.router)
app.include_router(audit_logs.router)
app.include_router(model_evaluation.router)


@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    db_connected = check_database_health()
    return {
        "status": "healthy" if db_connected else "degraded",
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "version": settings.SYSTEM_VERSION,
        "database": "connected" if db_connected else "unavailable",
        "llm_configured": bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip()),
    }


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
    print(f"[DatabaseException] {type(exc).__name__} on {request.url.path}")
    return JSONResponse(
        status_code=503,
        content={
            "status": "error",
            "message": "Database service temporarily unavailable.",
            "error_type": "DatabaseUnavailable",
        },
    )


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"[GlobalException] Unhandled {type(exc).__name__} on {request.url.path}")
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "An internal system error occurred. Telemetry recorded.",
            "error_type": type(exc).__name__,
        },
    )
