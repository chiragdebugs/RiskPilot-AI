import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.config import settings
from app.db.database import engine, Base
from app.routers import dashboard, transactions, investigations, simulation, review_queue, audit_logs, model_evaluation

# Create tables automatically on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Autonomous AI Agent for Real-Time Payment Risk & Fraud Investigation",
    version=settings.SYSTEM_VERSION,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Production deployments can restrict to specific domains
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "environment": settings.ENVIRONMENT,
        "version": settings.SYSTEM_VERSION,
        "llm_configured": bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY.strip())
    }

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print(f"[GlobalException] Unhandled exception on {request.url}: {exc}")
    return JSONResponse(
        status_code=500,
        content={
            "status": "error",
            "message": "An internal system error occurred. Telemetry recorded.",
            "error_type": type(exc).__name__
        }
    )
