"""Initial schema — all tables including user profile fields

Revision ID: 0001
Revises:
Create Date: 2026-05-27
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("email", sa.String(256), nullable=False),
        sa.Column("hashed_password", sa.String(256), nullable=False),
        sa.Column(
            "role",
            sa.Enum(
                "Student", "Research Group Lead", "Management Committee",
                "President", "Moderator", "Admin",
                name="userrole",
            ),
            nullable=False,
            server_default="Student",
        ),
        sa.Column("batch", sa.String(10)),
        sa.Column("program", sa.String(256)),
        sa.Column("research_group_id", sa.String(36)),  # indexed explicitly below
        sa.Column("is_active", sa.Boolean, nullable=False, server_default="true"),
        sa.Column("joined_date", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        # Profile
        sa.Column("bio", sa.Text),
        sa.Column("avatar_path", sa.String(512)),
        sa.Column("skills", postgresql.ARRAY(sa.String)),
        sa.Column("github_url", sa.String(256)),
        sa.Column("linkedin_url", sa.String(256)),
        sa.Column("portfolio_url", sa.String(256)),
        sa.Column("publications", postgresql.JSON),
        sa.Column("achievements", postgresql.JSON),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_research_group_id", "users", ["research_group_id"])

    op.create_table(
        "research_groups",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(128), nullable=False, unique=True),
        sa.Column("short_name", sa.String(16), nullable=False),
        sa.Column("domain", sa.String(128), nullable=False),
        sa.Column("description", sa.Text, nullable=False),
        sa.Column("supervisor", sa.String(128), nullable=False),
        sa.Column("lead_id", sa.String(36)),
        sa.Column("lead_name", sa.String(128)),
        sa.Column("lead_batch", sa.String(10)),
        sa.Column("member_count", sa.Integer, server_default="0"),
        sa.Column("tags", postgresql.ARRAY(sa.String)),
        sa.Column("status", sa.String(32), server_default="active"),
        sa.Column("formed", sa.String(10)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )

    op.create_table(
        "members",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), index=True),
        sa.Column("name", sa.String(128), nullable=False),
        sa.Column("email", sa.String(256), nullable=False, index=True),
        sa.Column("program", sa.String(256)),
        sa.Column("batch", sa.String(10)),
        sa.Column("research_group_id", sa.String(36), index=True),
        sa.Column("role", sa.String(64), server_default="Student"),
        sa.Column("joined_date", sa.DateTime(timezone=True)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )

    op.create_table(
        "notices",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("body", sa.Text, nullable=False),
        sa.Column("posted_by", sa.String(128), nullable=False),
        sa.Column("posted_by_id", sa.String(36), index=True),
        sa.Column("posted_by_role", sa.String(64), nullable=False),
        sa.Column("category", sa.String(32), nullable=False),
        sa.Column("pinned", sa.Boolean, nullable=False, server_default="false"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )

    op.create_table(
        "resources",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("resource_type", sa.String(32), nullable=False),
        sa.Column("file_type", sa.String(16), nullable=False),
        sa.Column("file_path", sa.String(512), nullable=False),
        sa.Column("file_size_bytes", sa.Integer),
        sa.Column("semester", sa.String(10)),
        sa.Column("year", sa.String(10)),
        sa.Column("uploaded_by_id", sa.String(36), nullable=False, index=True),
        sa.Column("uploaded_by_name", sa.String(128), nullable=False),
        sa.Column("research_group_id", sa.String(36), index=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )

    op.create_table(
        "news_articles",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(512), nullable=False),
        sa.Column("excerpt", sa.Text, nullable=False),
        sa.Column("body", sa.Text, nullable=False),
        sa.Column("author", sa.String(128), nullable=False),
        sa.Column("category", sa.String(64), nullable=False),
        sa.Column("published_date", sa.Date),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
    )


def downgrade() -> None:
    op.drop_table("news_articles")
    op.drop_table("resources")
    op.drop_table("notices")
    op.drop_table("members")
    op.drop_table("research_groups")
    op.drop_index("ix_users_email", table_name="users")
    op.drop_index("ix_users_research_group_id", table_name="users")
    op.drop_table("users")
    op.execute("DROP TYPE IF EXISTS userrole")
