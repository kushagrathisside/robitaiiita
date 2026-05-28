"""
Storage abstraction — local disk (dev) or MinIO / S3 (prod).

Backend is chosen at import time:
- If settings.s3_endpoint is set  → S3Storage (MinIO-compatible)
- Otherwise                        → LocalStorage  (files under settings.upload_dir)

Public API
----------
storage.put(key, data, content_type)  → relative key (same key you passed in)
storage.delete(key)
storage.url(key)                      → URL a browser can reach (presigned for S3,
                                        /api/files/<key> for local)
"""
import asyncio
import io
import os
from pathlib import Path

from app.config import settings


class LocalStorage:
    """Saves files under settings.upload_dir. Served via /api/files/<key> (auth-gated)."""

    def __init__(self) -> None:
        self._root = Path(settings.upload_dir)

    async def put(self, key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        dest = self._root / key
        dest.parent.mkdir(parents=True, exist_ok=True)
        await asyncio.to_thread(dest.write_bytes, data)
        return key

    async def delete(self, key: str) -> None:
        path = self._root / key
        await asyncio.to_thread(lambda: path.unlink(missing_ok=True))

    def url(self, key: str) -> str:
        return f"/api/files/{key}"

    def full_path(self, key: str) -> Path:
        return self._root / key


class S3Storage:
    """MinIO / S3-compatible object storage via the official minio client."""

    def __init__(self) -> None:
        from minio import Minio

        endpoint = settings.s3_endpoint.replace("http://", "").replace("https://", "")
        secure = settings.s3_endpoint.startswith("https://")
        self._client = Minio(
            endpoint,
            access_key=settings.s3_access_key,
            secret_key=settings.s3_secret_key,
            secure=secure,
        )
        self._bucket = settings.s3_bucket
        # Ensure bucket exists (sync, runs once at startup)
        if not self._client.bucket_exists(self._bucket):
            self._client.make_bucket(self._bucket)

    async def put(self, key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        await asyncio.to_thread(
            self._client.put_object,
            self._bucket, key, io.BytesIO(data), len(data),
            content_type=content_type,
        )
        return key

    async def delete(self, key: str) -> None:
        await asyncio.to_thread(self._client.remove_object, self._bucket, key)

    def url(self, key: str) -> str:
        from datetime import timedelta
        # Generate pre-signed URL using the public endpoint if configured
        client = self._client
        if settings.s3_public_endpoint:
            from minio import Minio
            pub = settings.s3_public_endpoint.replace("http://", "").replace("https://", "")
            secure = settings.s3_public_endpoint.startswith("https://")
            client = Minio(
                pub,
                access_key=settings.s3_access_key,
                secret_key=settings.s3_secret_key,
                secure=secure,
            )
        return client.presigned_get_object(self._bucket, key, expires=timedelta(hours=1))

    def full_path(self, key: str) -> Path:  # not meaningful for S3 but keeps interface uniform
        raise NotImplementedError("S3Storage has no local full_path")


def _build_backend() -> LocalStorage | S3Storage:
    if settings.s3_endpoint:
        return S3Storage()
    return LocalStorage()


storage: LocalStorage | S3Storage = _build_backend()
