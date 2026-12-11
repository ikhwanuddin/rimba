"""RIMBA: user.last_login_on and user.last_seen_on (admin sees last access).

Filled from what is already stored: last login = newest access token (tokens
are only removed on logout); last seen = newest of token, answer badge and
finished practice.

Revision ID: d5b8e1f0a3c6
Revises: c3f1a7d2e9b4
Create Date: 2026-12-11 16:00:00

"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "d5b8e1f0a3c6"
down_revision: Union[str, None] = "c3f1a7d2e9b4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

STAMP = sa.DateTime().with_variant(sa.TIMESTAMP(timezone=True), "postgresql")


def upgrade() -> None:
    with op.batch_alter_table("user", schema=None) as batch_op:
        batch_op.add_column(sa.Column("last_login_on", STAMP, nullable=True))
        batch_op.add_column(sa.Column("last_seen_on", STAMP, nullable=True))

    bind = op.get_bind()
    login = sa.text(
        "SELECT max(created_on) FROM accesstoken WHERE user_id = :u"
    )
    seen = sa.text(
        "SELECT max(t) FROM ("
        " SELECT created_on AS t FROM accesstoken WHERE user_id = :u"
        " UNION ALL SELECT created_on FROM annotation_status_badge WHERE user_id = :u"
        " UNION ALL SELECT created_on FROM feature_intro WHERE user_id = :u"
        ") AS x"
    )
    put = sa.text(
        'UPDATE "user" SET last_login_on = :a, last_seen_on = :b WHERE id = :u'
    )
    for (uid,) in bind.execute(sa.text('SELECT id FROM "user"')).all():
        a = bind.execute(login, {"u": uid}).scalar()
        b = bind.execute(seen, {"u": uid}).scalar()
        if a is not None or b is not None:
            bind.execute(put, {"a": a, "b": b, "u": uid})


def downgrade() -> None:
    with op.batch_alter_table("user", schema=None) as batch_op:
        batch_op.drop_column("last_seen_on")
        batch_op.drop_column("last_login_on")
