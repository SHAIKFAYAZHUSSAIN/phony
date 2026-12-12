from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api import admin, auth, faculty, reports, sessions, ws
from app.core.config import get_settings
from app.core.database import init_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="InterviewIQ AI Interview and Communication Coach for Colleges",
        lifespan=lifespan,
    )

    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(sessions.router)
    app.include_router(reports.router)
    app.include_router(faculty.router)
    app.include_router(admin.router)
    app.include_router(ws.router)

    @app.get("/api/health")
    def health() -> dict:
        return {
            "status": "ok",
            "rubric_version": settings.rubric_version,
            "prompt_version": settings.prompt_version,
            "llm_mode": "claude_api" if settings.anthropic_api_key else "local_deterministic",
        }

    return app


app = create_app()
