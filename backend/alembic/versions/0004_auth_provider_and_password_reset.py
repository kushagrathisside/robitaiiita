"""Auth provider column + password reset tokens table

Revision ID: 0004
Revises: 0003
Create Date: 2026-05-29

Changes
-------
users
  - Add auth_provider VARCHAR(16) DEFAULT 'local'
    Values: 'local' (Robita-managed password) | 'erp' (IIITA ERP, future)
    When auth_provider != 'local', change-password and forgot-password
    are disabled — credentials are managed by the external provider.

password_reset_tokens
  - id, user_id → users CASCADE, token_hash (unique), expires_at,
    used_at, created_at
  - Index on user_id for fast token lookup

events
  - id, title, type, date, description, location, created_by_id → users
  - For dashboard upcoming events / seminar calendar (Wave 5)
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── auth_provider on users ────────────────────────────────────────────────
    op.add_column("users", sa.Column(
        "auth_provider", sa.String(16), server_default="local", nullable=False
    ))

    # ── password_reset_tokens ─────────────────────────────────────────────────
    op.create_table(
        "password_reset_tokens",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("token_hash", name="uq_password_reset_token_hash"),
    )
    op.create_index("ix_password_reset_tokens_user_id", "password_reset_tokens", ["user_id"])

    # ── events ────────────────────────────────────────────────────────────────
    op.create_table(
        "events",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("event_type", sa.String(32), server_default="Event"),  # Event|Deadline|Workshop|Seminar
        sa.Column("event_date", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_date", sa.DateTime(timezone=True)),
        sa.Column("description", sa.Text),
        sa.Column("location", sa.String(256)),
        sa.Column("created_by_id", sa.String(36)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"], ondelete="SET NULL"),
    )
    op.create_index("ix_events_event_date", "events", ["event_date"])


def downgrade() -> None:
    op.drop_index("ix_events_event_date", table_name="events")
    op.drop_table("events")
    op.drop_index("ix_password_reset_tokens_user_id", table_name="password_reset_tokens")
    op.drop_table("password_reset_tokens")
    op.drop_column("users", "auth_provider")
