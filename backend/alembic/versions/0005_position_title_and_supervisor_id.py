"""Add position_title to users; supervisor_id to research_groups

Revision ID: 0005
Revises: 0004
Create Date: 2026-05-29

Changes
-------
users
  - Add position_title VARCHAR(128) NULL
    Stores a human-readable role/portfolio title (e.g. "President",
    "Events & Academic Activities Lead", "Head of CIR"). Set by Admin/CIR Head.

research_groups
  - Add supervisor_id VARCHAR(36) NULL
    FK (no constraint) to users.id — links a group to its faculty supervisor
    user record so the supervisor's full profile can be fetched. The legacy
    text column `supervisor` is kept for backward compatibility.
"""

from alembic import op
import sqlalchemy as sa

revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("position_title", sa.String(128), nullable=True))
    op.add_column("research_groups", sa.Column("supervisor_id", sa.String(36), nullable=True))


def downgrade() -> None:
    op.drop_column("research_groups", "supervisor_id")
    op.drop_column("users", "position_title")
