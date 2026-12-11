"""RIMBA: user.is_test, and how often a feature introduction was shown.

feature_intro rows so far were written when the practice was finished, so they
count as shown once and finished at created_on.

Revision ID: e7c2a9d4b1f8
Revises: d5b8e1f0a3c6
Create Date: 2026-12-11 22:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "e7c2a9d4b1f8"
down_revision: Union[str, None] = "d5b8e1f0a3c6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

STAMP = sa.DateTime().with_variant(sa.TIMESTAMP(timezone=True), "postgresql")


def upgrade() -> None:
    with op.batch_alter_table("user", schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                "is_test",
                sa.Boolean(),
                nullable=False,
                server_default=sa.false(),
            )
        )
    with op.batch_alter_table("feature_intro", schema=None) as batch_op:
        batch_op.add_column(
            sa.Column(
                "shown", sa.Integer(), nullable=False, server_default="0"
            )
        )
        batch_op.add_column(sa.Column("shown_on", STAMP, nullable=True))
        batch_op.add_column(sa.Column("finished_on", STAMP, nullable=True))
    op.execute(
        "UPDATE feature_intro SET shown = 1, shown_on = created_on,"
        " finished_on = created_on"
    )


def downgrade() -> None:
    with op.batch_alter_table("feature_intro", schema=None) as batch_op:
        batch_op.drop_column("finished_on")
        batch_op.drop_column("shown_on")
        batch_op.drop_column("shown")
    with op.batch_alter_table("user", schema=None) as batch_op:
        batch_op.drop_column("is_test")
