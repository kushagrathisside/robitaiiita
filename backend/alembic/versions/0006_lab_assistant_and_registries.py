"""Add Lab Assistant role; create assets, documents, hot_topics tables

Revision ID: 0006
Revises: 0005
Create Date: 2026-06-06

Changes
-------
userrole enum
  - ADD VALUE 'Lab Assistant'

New tables
  - assets             — lab hardware / equipment registry
  - documents          — institutional document registry (SOPs, policies, etc.)
  - hot_topics         — social feed posts
  - hot_topic_reactions — per-user reactions on posts
  - hot_topic_comments  — comment threads on posts

page_content
  - Seed 'conduct' CMS block for Code of Conduct page
"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0006"
down_revision: Union[str, None] = "0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── Extend userrole enum ──────────────────────────────────────────────────
    # PG 16 allows ADD VALUE inside a transaction; IF NOT EXISTS is safe for re-runs
    op.execute("ALTER TYPE userrole ADD VALUE IF NOT EXISTS 'Lab Assistant'")

    # ── Assets table ──────────────────────────────────────────────────────────
    op.create_table(
        "assets",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("name", sa.String(256), nullable=False),
        sa.Column("category", sa.String(64), nullable=False, server_default="Other"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("model_number", sa.String(128), nullable=True),
        sa.Column("serial_number", sa.String(128), nullable=True),
        sa.Column("location", sa.String(256), nullable=True),
        sa.Column("condition", sa.String(32), nullable=False, server_default="Good"),
        sa.Column("acquired_on", sa.Date, nullable=True),
        sa.Column("assigned_to_id", sa.String(36), nullable=True),
        sa.Column("assigned_to_name", sa.String(128), nullable=True),
        sa.Column("notes", sa.Text, nullable=True),
        sa.Column("created_by_id", sa.String(36), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # ── Documents table ───────────────────────────────────────────────────────
    op.create_table(
        "documents",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("doc_type", sa.String(64), nullable=False, server_default="Other"),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("version", sa.String(32), nullable=True),
        sa.Column("responsible_person", sa.String(128), nullable=True),
        sa.Column("file_path", sa.String(512), nullable=True),
        sa.Column("file_type", sa.String(16), nullable=True),
        sa.Column("file_size_bytes", sa.Integer, nullable=True),
        sa.Column("created_by_id", sa.String(36), nullable=False),
        sa.Column("created_by_name", sa.String(128), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # ── Hot Topics tables ─────────────────────────────────────────────────────
    op.create_table(
        "hot_topics",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("title", sa.String(256), nullable=False),
        sa.Column("body", sa.Text, nullable=False),
        sa.Column("author_id", sa.String(36), nullable=False, index=True),
        sa.Column("author_name", sa.String(128), nullable=False),
        sa.Column("author_role", sa.String(64), nullable=False),
        sa.Column("links", postgresql.JSONB, nullable=True, server_default="[]"),
        sa.Column("tags", postgresql.ARRAY(sa.String), nullable=True, server_default="{}"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "hot_topic_reactions",
        sa.Column("topic_id", sa.String(36),
                  sa.ForeignKey("hot_topics.id", ondelete="CASCADE"),
                  primary_key=True),
        sa.Column("user_id", sa.String(36), primary_key=True),
        sa.Column("reaction_type", sa.String(32), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    op.create_table(
        "hot_topic_comments",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("topic_id", sa.String(36),
                  sa.ForeignKey("hot_topics.id", ondelete="CASCADE"),
                  nullable=False, index=True),
        sa.Column("author_id", sa.String(36), nullable=False),
        sa.Column("author_name", sa.String(128), nullable=False),
        sa.Column("body", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )

    # ── Seed Code of Conduct CMS block ────────────────────────────────────────
    op.execute("""
        INSERT INTO page_content (slug, section, title, body, updated_at)
        VALUES (
            'conduct',
            'conduct',
            'Code of Conduct',
            '## Academic Integrity
All members must uphold the highest standards of academic honesty. Fabrication, falsification, or plagiarism of research data, publications, or institutional records is strictly prohibited.

## Respectful Conduct
Members must treat all peers, faculty, staff, and external collaborators with respect and professionalism. Harassment, discrimination, or intimidation of any form will not be tolerated.

## Responsible Use of Resources
Institutional hardware, software, lab equipment, and computing resources are provided for academic and research purposes only. Misuse, unauthorised removal, or damage to institutional assets is a disciplinary matter.

## Confidentiality
Members must not disclose confidential research data, unpublished findings, or sensitive institutional information without authorisation from the Head, CIR.

## Research Group Obligations
Research Group Leads must submit monthly progress updates. Members must actively contribute to group activities and maintain documentation of their work.

## Conflict of Interest
Members must disclose any conflict of interest that could affect their objectivity in research, governance, or resource allocation decisions.

## Compliance with Constitution
All members are required to act in accordance with the Provisional Constitution of Robita and all institutional policies of IIIT Allahabad and CIR.

## Reporting Violations
Concerns about conduct violations should be raised with the Moderator or Head, CIR. Complaints are treated confidentially and reviewed by the relevant Disciplinary Committee.',
            NOW()
        )
        ON CONFLICT (slug) DO NOTHING
    """)


def downgrade() -> None:
    op.execute("DELETE FROM page_content WHERE slug = 'conduct'")
    op.drop_table("hot_topic_comments")
    op.drop_table("hot_topic_reactions")
    op.drop_table("hot_topics")
    op.drop_table("documents")
    op.drop_table("assets")
    # Note: PostgreSQL does not support removing enum values; Lab Assistant enum value remains
