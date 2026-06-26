from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.core.config import settings
from app.core.logging import logger
from app.core.database import engine
from app.core.exceptions import setup_exception_handlers
from app.api.v1.api import api_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting up FastAPI application...")
    # Create tables if they do not exist
    try:
        from app.core.database import Base, SessionLocal
        from app.models import models
        from app.core.seeding import seed_database
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables initialized/verified.")
        
        # Seed database
        db = SessionLocal()
        try:
            seed_database(db)
        finally:
            db.close()
    except Exception as e:
        logger.error(f"Error creating/seeding database: {e}")

    # Verify DB connectivity on startup, log warning on failure but don't crash
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
            logger.info("Database connection verified successfully during startup.")
    except Exception as e:
        logger.warning(f"Database connection verification failed during startup: {e}")
    yield
    logger.info("Shutting down FastAPI application...")

def create_application() -> FastAPI:
    app = FastAPI(
        title=settings.PROJECT_NAME,
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        docs_url=f"{settings.API_V1_STR}/docs",
        redoc_url=f"{settings.API_V1_STR}/redoc",
        debug=settings.DEBUG,
        lifespan=lifespan
    )

    # Configure CORS
    if settings.BACKEND_CORS_ORIGINS:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    # Register Global Exception Handlers
    setup_exception_handlers(app)

    # Include API Routers
    app.include_router(api_router, prefix=settings.API_V1_STR)

    return app

app = create_application()
