import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.config import settings
from app.dependencies import ActiveUser
from app.limiter import limiter
from app.routers import (
    auth, members, news, notices, profile, research_groups, resources,
    publications, achievements, projects, group_updates, page_content, admin,
    search, events, public, assets, documents, hot_topics,
)
from app.storage import storage, LocalStorage

logger = logging.getLogger("robita")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_secrets()
    await _check_migrations()
    yield


async def _check_migrations() -> None:
    """Warn (don't crash) if DB is behind the latest Alembic revision."""
    try:
        from alembic.config import Config
        from alembic.runtime.migration import MigrationContext
        from alembic.script import ScriptDirectory
        from app.database import engine

        alembic_cfg = Config("alembic.ini")
        script = ScriptDirectory.from_config(alembic_cfg)

        async with engine.connect() as conn:
            def _read(sync_conn):
                ctx = MigrationContext.configure(sync_conn)
                return set(ctx.get_current_heads()), set(script.get_heads())

            current, head = await conn.run_sync(_read)

        if current != head:
            logger.warning(
                "DB migrations out of date — current: %s, head: %s. "
                "Run: docker compose exec backend alembic upgrade head",
                current, head,
            )
    except Exception as exc:
        logger.warning("Could not check migration status: %s", exc)


# ── App ────────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="Robita CIR API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
if settings.rate_limit_enabled:
    # SlowAPIMiddleware (a BaseHTTPMiddleware) wraps every request in a separate
    # anyio task, which conflicts with asyncpg's event-loop tracking and breaks
    # async DB access — only register it when rate limiting is actually active
    # (it's a no-op without it, since RATE_LIMIT_ENABLED=false also disables `limiter`).
    app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
    expose_headers=["X-Total-Count"],
)

# ── Routers ────────────────────────────────────────────────────────────────────

app.include_router(auth.router)
app.include_router(research_groups.router)
app.include_router(members.router)
app.include_router(notices.router)
app.include_router(resources.router)
app.include_router(news.router)
app.include_router(profile.router)
app.include_router(publications.router)
app.include_router(achievements.router)
app.include_router(projects.router)
app.include_router(group_updates.router)
app.include_router(page_content.router)
app.include_router(admin.router)
app.include_router(search.router)
app.include_router(events.router)
app.include_router(public.router)
app.include_router(assets.router)
app.include_router(documents.router)
app.include_router(hot_topics.router)


# ── Authenticated static file serving (local storage only) ────────────────────
# For S3/MinIO deployments, download endpoints redirect to presigned URLs instead.

@app.get("/api/files/{file_path:path}", tags=["files"])
async def serve_file(file_path: str, _: ActiveUser):
    """Serve uploaded files (avatars, resources) with authentication."""
    if not isinstance(storage, LocalStorage):
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="File not served locally")
    full = storage.full_path(file_path)
    # Prevent path traversal
    try:
        full.resolve().relative_to(storage._root.resolve())
    except ValueError:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, detail="Invalid path")
    if not full.exists():
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="File not found")
    return FileResponse(str(full))


# ── Health ─────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["health"])
async def health():
    return {"status": "ok"}


@app.get("/health/db", tags=["health"])
async def health_db():
    from sqlalchemy import text
    from app.database import engine
    async with engine.connect() as conn:
        await conn.execute(text("SELECT 1"))
    pool = engine.pool
    return {
        "status": "ok",
        "pool_size": pool.size(),
        "checked_in": pool.checkedin(),
        "checked_out": pool.checkedout(),
        "overflow": pool.overflow(),
    }
