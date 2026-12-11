"""RIMBA: feature_intro table (finished "what's new" introductions per user).

Revision ID: c3f1a7d2e9b4
Revises: a8a44e0eea11
Create Date: 2026-12-11 12:00:00

"""

from typing import Sequence, Union

import fastapi_users_db_sqlalchemy.generics
import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "c3f1a7d2e9b4"
down_revision: Union[str, None] = "a8a44e0eea11"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "feature_intro",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "user_id",
            fastapi_users_db_sqlalchemy.generics.GUID(),
            nullable=False,
        ),
        sa.Column("feature", sa.String(), nullable=False),
        sa.Column(
            "created_on",
            sa.DateTime().with_variant(
                sa.TIMESTAMP(timezone=True), "postgresql"
            ),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["user.id"],
            name=op.f("fk_feature_intro_user_id_user"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_feature_intro")),
        sa.UniqueConstraint(
            "user_id", "feature", name=op.f("uq_feature_intro_user_id")
        ),
    )
    op.create_index(
        op.f("ix_feature_intro_user_id"),
        "feature_intro",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_feature_intro_user_id"), table_name="feature_intro")
    op.drop_table("feature_intro")
