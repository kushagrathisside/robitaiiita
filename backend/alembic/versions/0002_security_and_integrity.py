"""Security hardening and data integrity improvements

Revision ID: 0002
Revises: 0001
Create Date: 2026-05-27

Changes
-------
- FK constraints on members (user_id → users, research_group_id → research_groups)
- FK constraint on notices.posted_by_id → users (SET NULL on delete)
- FK constraint on resources.uploaded_by_id → users (RESTRICT on delete)
- Unique composite index on (members.user_id, members.research_group_id)
- Index on audit_log(actor_id, created_at)
- New table: refresh_tokens
- New table: audit_log
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── refresh_tokens ────────────────────────────────────────────────────────
    op.create_table(
        "refresh_tokens",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("revoked_at", sa.DateTime(timezone=True)),
        sa.Column("user_agent", sa.String(512)),
        sa.Column("ip_address", sa.String(45)),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.UniqueConstraint("token_hash", name="uq_refresh_tokens_hash"),
    )
    op.create_index("ix_refresh_tokens_user_id", "refresh_tokens", ["user_id"])

    # ── audit_log ─────────────────────────────────────────────────────────────
    op.create_table(
        "audit_log",
        sa.Column("id", sa.BigInteger, primary_key=True, autoincrement=True),
        sa.Column("actor_id", sa.String(36)),          # no FK — preserved after user deletion
        sa.Column("actor_name", sa.String(128)),
        sa.Column("action", sa.String(64), nullable=False),
        sa.Column("target_type", sa.String(32)),
        sa.Column("target_id", sa.String(36)),
        sa.Column("detail", postgresql.JSONB),
        sa.Column("ip_address", sa.String(45)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )
    op.create_index("ix_audit_log_actor_created", "audit_log", ["actor_id", "created_at"])

    # ── FK constraints on members ─────────────────────────────────────────────
    op.create_foreign_key(
        "fk_members_user", "members", "users",
        ["user_id"], ["id"], ondelete="SET NULL",
    )
    op.create_foreign_key(
        "fk_members_group", "members", "research_groups",
        ["research_group_id"], ["id"], ondelete="CASCADE",
    )
    # Prevent duplicate group membership
    op.create_unique_constraint(
        "uq_members_user_group", "members", ["user_id", "research_group_id"],
    )

    # ── FK on notices.posted_by_id ────────────────────────────────────────────
    op.create_foreign_key(
        "fk_notices_posted_by", "notices", "users",
        ["posted_by_id"], ["id"], ondelete="SET NULL",
    )

    # ── FK on resources.uploaded_by_id ────────────────────────────────────────
    op.create_foreign_key(
        "fk_resources_uploader", "resources", "users",
        ["uploaded_by_id"], ["id"], ondelete="RESTRICT",
    )

    # GIN indexes on publications/achievements require JSONB type (columns are JSON).
    # Add these after migrating those columns to JSONB if full-text JSON search is needed.


def downgrade() -> None:
    op.drop_constraint("fk_resources_uploader", "resources", type_="foreignkey")
    op.drop_constraint("fk_notices_posted_by", "notices", type_="foreignkey")
    op.drop_constraint("uq_members_user_group", "members", type_="unique")
    op.drop_constraint("fk_members_group", "members", type_="foreignkey")
    op.drop_constraint("fk_members_user", "members", type_="foreignkey")
    op.drop_index("ix_audit_log_actor_created", table_name="audit_log")
    op.drop_table("audit_log")
    op.drop_index("ix_refresh_tokens_user_id", table_name="refresh_tokens")
    op.drop_table("refresh_tokens")
