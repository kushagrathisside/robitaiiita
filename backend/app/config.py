import sys
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_SECRET = "dev_secret_key_change_in_production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+asyncpg://robita:robita_dev_pw@db:5432/robita_db"
    secret_key: str = _DEV_SECRET
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 30

    cors_origins: str = "http://localhost:5173,http://localhost"

    upload_dir: str = "/data/uploads"
    max_upload_mb: int = 50

    # Object storage (MinIO / S3-compatible)
    s3_endpoint: str = ""
    s3_access_key: str = "minioadmin"
    s3_secret_key: str = "minioadmin"
    s3_bucket: str = "robita"
    s3_public_endpoint: str = ""

    # Rate limiting
    rate_limit_enabled: bool = True

    # ── Email (SMTP) ──────────────────────────────────────────────────────────
    # Leave smtp_host empty to disable email sending (tokens still generated;
    # reset links are logged to stdout — useful for development).
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_pass: str = ""
    smtp_from: str = "noreply@robita.iiita.ac.in"
    smtp_tls: bool = True          # STARTTLS on port 587; set False for port 465 SSL

    # ── ERP integration (future) ──────────────────────────────────────────────
    # When set, the ERP sync job will use these credentials.
    # Leave empty until IIITA ERP API is available.
    erp_api_url: str = ""
    erp_api_key: str = ""

    # ── Redis (job queue) ─────────────────────────────────────────────────────
    redis_url: str = "redis://redis:6379/0"

    # ── Frontend ───────────────────────────────────────────────────────────────
    # Base URL the browser uses to reach the frontend (no trailing slash).
    # Used to build password-reset links in emails.
    frontend_base_url: str = "http://localhost"

    # ── Cookie security ────────────────────────────────────────────────────────
    # Set True in production (HTTPS). False in dev (HTTP) so the browser
    # stores the httponly refresh-token cookie over plain HTTP.
    cookie_secure: bool = False

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    @property
    def email_configured(self) -> bool:
        return bool(self.smtp_host and self.smtp_user)

    def validate_secrets(self) -> None:
        if self.secret_key == _DEV_SECRET and self.rate_limit_enabled:
            print(
                "\n[FATAL] SECRET_KEY is the insecure development default. "
                "Generate one with:  python -c \"import secrets; print(secrets.token_hex(32))\"\n",
                file=sys.stderr,
            )
            sys.exit(1)


settings = Settings()
