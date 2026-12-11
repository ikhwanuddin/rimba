"""RIMBA: "what's new" introductions an account has finished.

GET lists the feature keys the current user has finished; POST marks one as
finished (idempotent). Only this row is stored: the practice itself saves nothing.
"""

import re
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select

from rimba import models, schemas
from rimba.routes.dependencies import Session, get_current_user_dependency
from rimba.routes.dependencies.settings import RimbaSettings

__all__ = ["get_feature_intros_router"]

FEATURE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")


def get_feature_intros_router(settings: RimbaSettings) -> APIRouter:
    active_user = get_current_user_dependency(settings)
    router = APIRouter()

    @router.get("/", response_model=list[str])
    async def finished(
        session: Session,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        F = models.FeatureIntro
        rows = await session.scalars(
            select(F.feature).where(F.user_id == user.id).order_by(F.id)
        )
        return list(rows)

    @router.post("/", response_model=list[str])
    async def finish(
        session: Session,
        feature: str,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        if not FEATURE.match(feature):
            raise HTTPException(422, "feature must be a short lowercase key")
        F = models.FeatureIntro
        done = set(
            await session.scalars(
                select(F.feature).where(F.user_id == user.id)
            )
        )
        if feature not in done:
            session.add(F(user_id=user.id, feature=feature))
            await session.commit()
        rows = await session.scalars(
            select(F.feature).where(F.user_id == user.id).order_by(F.id)
        )
        return list(rows)

    return router
