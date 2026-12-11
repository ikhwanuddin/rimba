"""RIMBA: "what's new" introductions a user has been shown.

When a release adds a feature for annotators, the pages open a short practice of
it by themselves (nothing is saved but this row) until it has been shown SHOWS
times, at most once a day; it can be closed without finishing. One row per user
and feature key, e.g. "dengar-pilihan".
"""

import datetime
from typing import Optional
from uuid import UUID

import sqlalchemy.orm as orm
from sqlalchemy import TIMESTAMP, DateTime, ForeignKey, UniqueConstraint

from rimba.models.base import Base

__all__ = ["FeatureIntro"]


class FeatureIntro(Base):
    """An introduction shown to a user (user x feature key)."""

    __tablename__ = "feature_intro"
    __table_args__ = (UniqueConstraint("user_id", "feature"),)

    id: orm.Mapped[int] = orm.mapped_column(primary_key=True, init=False)
    user_id: orm.Mapped[UUID] = orm.mapped_column(
        ForeignKey("user.id", ondelete="CASCADE"), index=True
    )
    feature: orm.Mapped[str] = orm.mapped_column()
    shown: orm.Mapped[int] = orm.mapped_column(default=0)
    """How many times it opened by itself (manual replays do not count)."""
    shown_on: orm.Mapped[Optional[datetime.datetime]] = orm.mapped_column(
        DateTime().with_variant(TIMESTAMP(timezone=True), "postgresql"),
        default=None,
    )
    """When it last opened by itself (UTC)."""
    finished_on: orm.Mapped[Optional[datetime.datetime]] = orm.mapped_column(
        DateTime().with_variant(TIMESTAMP(timezone=True), "postgresql"),
        default=None,
    )
    """When the practice was first finished (UTC); None if only closed."""
