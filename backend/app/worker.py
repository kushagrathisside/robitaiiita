"""arq worker entry point.

Run with:  python -m arq app.worker.WorkerSettings

In Docker the worker service uses this as its command.
"""
from arq import cron
from arq.connections import RedisSettings

from app.config import settings
from app.jobs import (
    cleanup_expired_tokens_job,
    reconcile_member_counts_job,
    send_email_job,
)


async def startup(ctx):
    import logging
    logging.basicConfig(level=logging.INFO)


class WorkerSettings:
    redis_settings = RedisSettings.from_dsn(settings.redis_url)
    on_startup = startup

    functions = [send_email_job]

    # Nightly cron jobs
    cron_jobs = [
        cron(cleanup_expired_tokens_job, hour=3, minute=0),       # 03:00 UTC
        cron(reconcile_member_counts_job, hour=3, minute=15),     # 03:15 UTC
    ]

    max_jobs = 10
    job_timeout = 60  # seconds
