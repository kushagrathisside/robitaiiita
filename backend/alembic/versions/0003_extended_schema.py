"""Extended schema: faculty/alumni/CIR Head roles; normalized publications &
achievements; projects, group updates, notice reads, page content CMS;
restructured members table (remove denorm columns, add role_in_group).

Revision ID: 0003
Revises: 0002
Create Date: 2026-05-28

Changes
-------
Roles
  - userrole enum: ADD Faculty, Alumni; RENAME President → CIR Head
Members table
  - Add role_in_group VARCHAR(16) (lead / member)
  - Drop denormalised columns: name, email, program, batch, role
Users table
  - Drop JSON columns: publications, achievements (moved to own tables)
New tables
  - publications        — one row per publication per user
  - achievements        — one row per achievement per user
  - projects            — research group projects
  - project_members     — project ↔ user junction
  - group_updates       — monthly group progress reports
  - notice_reads        — lightweight read-receipt per (notice, user)
  - page_content        — CMS blocks editable by CIR Head / Admin
  - faculty_profiles    — 1-to-1 extension for Faculty users
  - alumni_profiles     — 1-to-1 extension for Alumni users
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── Extend userrole enum (PG 16 allows enum changes inside a transaction) ──
    op.execute("ALTER TYPE userrole RENAME VALUE 'President' TO 'CIR Head'")
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'Faculty'")
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'Alumni'")

    # ── Restructure members table ────────────────────────────────────────────────
    op.add_column("members", sa.Column(
        "role_in_group", sa.String(16), server_default="member", nullable=False
    ))
    # Promote existing RG Leads to 'lead' within their group record
    op.execute("""
        UPDATE members m
        SET    role_in_group = 'lead'
        FROM   users u
        WHERE  m.user_id = u.id
          AND  u.role = 'Research Group Lead'
    """)
    # Drop denormalised columns (data now fetched via users JOIN)
    op.drop_column("members", "name")
    op.drop_column("members", "email")
    op.drop_column("members", "program")
    op.drop_column("members", "batch")
    op.drop_column("members", "role")

    # ── Remove JSON columns from users (data moves to normalised tables) ────────
    # Note: seed data has no publications/achievements; real deployments should
    # run a data-migration script before applying this migration.
    op.drop_column("users", "publications")
    op.drop_column("users", "achievements")

    # ── publications ─────────────────────────────────────────────────────────────
    op.create_table(
        "publications",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("title", sa.String(512), nullable=False),
        sa.Column("venue", sa.String(256)),
        sa.Column("year", sa.Integer),
        sa.Column("url", sa.String(512)),
        sa.Column("authors", sa.Text),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_publications_user_id", "publications", ["user_id"])

    # ── achievements ─────────────────────────────────────────────────────────────
    op.create_table(
        "achievements",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("date", sa.Date),
        sa.Column("description", sa.Text),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_achievements_user_id", "achievements", ["user_id"])

    # ── projects ─────────────────────────────────────────────────────────────────
    op.create_table(
        "projects",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("research_group_id", sa.String(36), nullable=False),
        sa.Column("name", sa.String(256), nullable=False),
        sa.Column("description", sa.Text),
        sa.Column("status", sa.String(32), server_default="active"),
        sa.Column("created_by_id", sa.String(36)),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["research_group_id"], ["research_groups.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["created_by_id"], ["users.id"], ondelete="SET NULL"),
    )
    op.create_index("ix_projects_research_group_id", "projects", ["research_group_id"])

    # ── project_members ──────────────────────────────────────────────────────────
    op.create_table(
        "project_members",
        sa.Column("project_id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.ForeignKeyConstraint(["project_id"], ["projects.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("project_id", "user_id"),
    )

    # ── group_updates ─────────────────────────────────────────────────────────────
    op.create_table(
        "group_updates",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("research_group_id", sa.String(36), nullable=False),
        sa.Column("submitted_by_id", sa.String(36)),
        sa.Column("month", sa.String(7), nullable=False),   # 'YYYY-MM'
        sa.Column("summary", sa.Text, nullable=False),
        sa.Column("projects_text", sa.Text),
        sa.Column("developments", sa.Text),
        sa.Column("goals", sa.Text),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["research_group_id"], ["research_groups.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["submitted_by_id"], ["users.id"], ondelete="SET NULL"),
        sa.UniqueConstraint("research_group_id", "month", name="uq_group_updates_group_month"),
    )
    op.create_index("ix_group_updates_group_id", "group_updates", ["research_group_id"])

    # ── notice_reads ──────────────────────────────────────────────────────────────
    op.create_table(
        "notice_reads",
        sa.Column("notice_id", sa.String(36), nullable=False),
        sa.Column("user_id", sa.String(36), nullable=False),
        sa.Column("read_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["notice_id"], ["notices.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("notice_id", "user_id"),
    )

    # ── page_content (CMS) ────────────────────────────────────────────────────────
    op.create_table(
        "page_content",
        sa.Column("slug", sa.String(128), primary_key=True),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("body", sa.Text, nullable=False, server_default=""),
        sa.Column("section", sa.String(64), nullable=False),
        sa.Column("updated_by_id", sa.String(36)),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()")),
        sa.ForeignKeyConstraint(["updated_by_id"], ["users.id"], ondelete="SET NULL"),
    )

    # ── faculty_profiles ──────────────────────────────────────────────────────────
    op.create_table(
        "faculty_profiles",
        sa.Column("user_id", sa.String(36), primary_key=True),
        sa.Column("department", sa.String(256)),
        sa.Column("designation", sa.String(128)),
        sa.Column("office", sa.String(128)),
        sa.Column("research_interests", sa.Text),
        sa.Column("joining_year", sa.String(10)),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )

    # ── alumni_profiles ───────────────────────────────────────────────────────────
    op.create_table(
        "alumni_profiles",
        sa.Column("user_id", sa.String(36), primary_key=True),
        sa.Column("graduation_year", sa.String(10)),
        sa.Column("current_position", sa.String(256)),
        sa.Column("company", sa.String(256)),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
    )


def downgrade() -> None:
    op.drop_table("alumni_profiles")
    op.drop_table("faculty_profiles")
    op.drop_table("page_content")
    op.drop_table("notice_reads")
    op.drop_index("ix_group_updates_group_id", table_name="group_updates")
    op.drop_table("group_updates")
    op.drop_table("project_members")
    op.drop_index("ix_projects_research_group_id", table_name="projects")
    op.drop_table("projects")
    op.drop_index("ix_achievements_user_id", table_name="achievements")
    op.drop_table("achievements")
    op.drop_index("ix_publications_user_id", table_name="publications")
    op.drop_table("publications")

    # Restore JSON columns to users
    op.add_column("users", sa.Column("publications", postgresql.JSON))
    op.add_column("users", sa.Column("achievements", postgresql.JSON))

    # Restore denormalised columns to members
    op.add_column("members", sa.Column("role", sa.String(64), server_default="Student"))
    op.add_column("members", sa.Column("name", sa.String(128)))
    op.add_column("members", sa.Column("email", sa.String(256)))
    op.add_column("members", sa.Column("program", sa.String(256)))
    op.add_column("members", sa.Column("batch", sa.String(10)))
    op.drop_column("members", "role_in_group")

    # Rename enum values back; Faculty and Alumni values cannot be removed from PG enum
    op.execute("ALTER TYPE userrole RENAME VALUE 'CIR Head' TO 'President'")
