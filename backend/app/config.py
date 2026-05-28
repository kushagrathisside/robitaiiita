import sys
from pydantic_settings import BaseSettings, SettingsConfigDict

_DEV_SECRET = "dev_secret_key_change_in_production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str = "postgresql+asyncpg://robita:robita_dev_pw@db:5432/robita_db"
    secret_key: str = _DEV_SECRET
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15          # short-lived; refresh rotates it
    refresh_token_expire_days: int = 30

    cors_origins: str = "http://localhost:5173,http://localhost"

    upload_dir: str = "/data/uploads"
    max_upload_mb: int = 50

    # Object storage (MinIO / S3-compatible). Leave s3_endpoint empty to use local disk.
    s3_endpoint: str = ""
    s3_access_key: str = "minioadmin"
    s3_secret_key: str = "minioadmin"
    s3_bucket: str = "robita"
    # Public URL for pre-signed links (may differ from internal endpoint in Docker)
    s3_public_endpoint: str = ""

    # Rate limiting
    rate_limit_enabled: bool = True

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    def validate_secrets(self) -> None:
        """Call on startup. Refuses to run with the dev secret key in production."""
        if self.secret_key == _DEV_SECRET and self.rate_limit_enabled:
            # rate_limit_enabled=False is the test/dev escape hatch
            print(
                "\n[FATAL] SECRET_KEY is the insecure development default. "
                "Generate one with:  python -c \"import secrets; print(secrets.token_hex(32))\"\n",
                file=sys.stderr,
            )
            sys.exit(1)


settings = Settings()
