"""RIMBA: "what's new" introductions an account has been shown.

GET lists, per feature key the account has seen, how often it opened by itself,
whether the practice was finished, and whether it is due to open by itself
again. A key not listed has never been shown and is due. POST records one
showing (shown=true, when it opened by itself) and/or a finished practice
(finished=true). Only this row is stored: the practice itself saves nothing.

An introduction opens by itself SHOWS times, at most once a calendar day in
Western Indonesia Time (where the annotators work), finished or closed.
"""

import datetime
import re
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select

from rimba import models, schemas
from rimba.routes.dependencies import Session, get_current_user_dependency
from rimba.routes.dependencies.settings import RimbaSettings

__all__ = ["get_feature_intros_router", "SHOWS"]

FEATURE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")
SHOWS = 2
WIB = datetime.timedelta(hours=7)


class IntroState(BaseModel):
    feature: str
    shown: int
    finished: bool
    due: bool


def _wib_day(t: datetime.datetime) -> datetime.date:
    if t.tzinfo is None:
        t = t.replace(tzinfo=datetime.timezone.utc)
    return (t.astimezone(datetime.timezone.utc) + WIB).date()


def _state(row: models.FeatureIntro, now: datetime.datetime) -> IntroState:
    due = row.shown < SHOWS and (
        row.shown_on is None or _wib_day(row.shown_on) < _wib_day(now)
    )
    return IntroState(
        feature=row.feature,
        shown=row.shown,
        finished=row.finished_on is not None,
        due=due,
    )


def get_feature_intros_router(settings: RimbaSettings) -> APIRouter:
    active_user = get_current_user_dependency(settings)
    router = APIRouter()

    async def states(session, user_id) -> list[IntroState]:
        F = models.FeatureIntro
        now = datetime.datetime.now(datetime.timezone.utc)
        rows = await session.scalars(
            select(F).where(F.user_id == user_id).order_by(F.id)
        )
        return [_state(r, now) for r in rows]

    @router.get("/", response_model=list[IntroState])
    async def shown(
        session: Session,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        return await states(session, user.id)

    @router.post("/", response_model=list[IntroState])
    async def record(
        session: Session,
        feature: str,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
        shown: bool = True,
        finished: bool = False,
    ):
        if not FEATURE.match(feature):
            raise HTTPException(422, "feature must be a short lowercase key")
        F = models.FeatureIntro
        row = await session.scalar(
            select(F).where(F.user_id == user.id, F.feature == feature)
        )
        if row is None:
            row = F(user_id=user.id, feature=feature)
            session.add(row)
        now = datetime.datetime.now(datetime.timezone.utc)
        if shown:
            row.shown = (row.shown or 0) + 1
            row.shown_on = now
        if finished and row.finished_on is None:
            row.finished_on = now
        await session.commit()
        return await states(session, user.id)

    return router
