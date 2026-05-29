"""arq background jobs.

Jobs are picked up by the worker process (app/worker.py).
They can also be enqueued from the FastAPI app via:
  from arq import create_pool
  redis = await create_pool(RedisSettings.from_dsn(settings.redis_url))
  await redis.enqueue_job("send_email_job", to=..., subject=..., ...)
"""
import logging
from datetime import datetime, timezone

from app.config import settings
from app.email import send_email

logger = logging.getLogger("robita.jobs")


async def send_email_job(ctx, *, to: str, subject: str, html_body: str, text_body: str = "") -> None:
    """Send a transactional email asynchronously."""
    await send_email(to, subject, html_body, text_body)


async def cleanup_expired_tokens_job(ctx) -> None:
    """Delete expired and used refresh tokens + password reset tokens."""
    from sqlalchemy import delete, text
    from app.database import async_session_factory

    async with async_session_factory() as db:
        now = datetime.now(timezone.utc)
        # Expired or revoked refresh tokens older than 7 days
        await db.execute(text(
            "DELETE FROM refresh_tokens WHERE expires_at < NOW() - INTERVAL '7 days'"
        ))
        # Used or expired password reset tokens
        await db.execute(text(
            "DELETE FROM password_reset_tokens "
            "WHERE used_at IS NOT NULL OR expires_at < NOW() - INTERVAL '1 day'"
        ))
        await db.commit()
    logger.info("cleanup_expired_tokens_job: done")


async def reconcile_member_counts_job(ctx) -> None:
    """Sync research_groups.member_count against actual members table rows."""
    from sqlalchemy import text
    from app.database import async_session_factory

    async with async_session_factory() as db:
        await db.execute(text("""
            UPDATE research_groups rg
            SET    member_count = (
                SELECT COUNT(*) FROM members m WHERE m.research_group_id = rg.id
            )
        """))
        await db.commit()
    logger.info("reconcile_member_counts_job: done")
