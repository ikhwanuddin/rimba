"""RIMBA: which "what's new" introductions a user has finished.

When a release adds a feature for annotators, the annotation page walks every
account through a short practice of it once (nothing is saved but this row).
One row per user and feature key, e.g. "dengar-pilihan".
"""

from uuid import UUID

import sqlalchemy.orm as orm
from sqlalchemy import ForeignKey, UniqueConstraint

from rimba.models.base import Base

__all__ = ["FeatureIntro"]


class FeatureIntro(Base):
    """A finished introduction (user x feature key)."""

    __tablename__ = "feature_intro"
    __table_args__ = (UniqueConstraint("user_id", "feature"),)

    id: orm.Mapped[int] = orm.mapped_column(primary_key=True, init=False)
    user_id: orm.Mapped[UUID] = orm.mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True
    )
    feature: orm.Mapped[str] = orm.mapped_column()
