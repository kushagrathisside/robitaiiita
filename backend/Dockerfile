# ── Stage 1: Dependencies ──────────────────────────────────────────────────────
FROM python:3.12-slim AS base

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
# wheels/ is pre-downloaded on the host via:
#   pip download -r requirements.txt -d wheels
# This avoids needing PyPI access inside the Docker build (WSL2 DNS workaround).
COPY wheels/ ./wheels/
RUN pip install --no-cache-dir --no-index --find-links=./wheels -r requirements.txt

# ── Stage 2: Runtime ───────────────────────────────────────────────────────────
FROM base AS runtime

COPY . .

RUN mkdir -p /data/uploads

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD python -c "import httpx; httpx.get('http://localhost:8000/health').raise_for_status()"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
