"""Authentication dependencies."""

import datetime
from typing import Annotated
from uuid import UUID

from fastapi import Depends
from fastapi_users import FastAPIUsers
from fastapi_users.authentication import AuthenticationBackend
from sqlalchemy import update

from rimba import models
from rimba.routes.dependencies.session import Session
from rimba.routes.dependencies.settings import RimbaSettings
from rimba.routes.dependencies.users import get_user_manager
from rimba.system import auth

SEEN_EVERY = datetime.timedelta(minutes=5)


def get_access_token_db(
    session: Session,
):
    """Get the access token database."""
    return auth.get_access_token_db(session)


async def get_database_strategy(
    token_db: Annotated[auth.TokenDatabase, Depends(get_access_token_db)],
):
    """Get the authentication strategy."""
    return auth.get_database_strategy(token_db)


def get_auth_backend(
    settings: RimbaSettings,
):
    """Get the authentication strategy."""
    cookie_transport = auth.get_cookie_transport(settings)
    return AuthenticationBackend(
        name="database",
        transport=cookie_transport,
        get_strategy=get_database_strategy,
    )


def get_users_api(settings: RimbaSettings):
    """Get the users API."""
    auth_backend = get_auth_backend(settings)
    return FastAPIUsers[models.User, UUID](  # type: ignore
        get_user_manager,
        [auth_backend],
    )


def get_current_user_dependency(
    settings: RimbaSettings,
):
    """Get the current user."""
    current = get_users_api(settings).current_user(active=True)

    async def active_user(
        session: Session,
        user: Annotated[models.User, Depends(current)],
    ) -> models.User:
        # RIMBA: last access for the admin Report, written at most once per
        # SEEN_EVERY so ordinary requests stay read-only.
        now = datetime.datetime.now(datetime.timezone.utc)
        seen = user.last_seen_on
        if seen is not None and seen.tzinfo is None:
            seen = seen.replace(tzinfo=datetime.timezone.utc)
        if seen is None or now - seen >= SEEN_EVERY:
            await session.execute(
                update(models.User)
                .where(models.User.id == user.id)
                .values(last_seen_on=now)
            )
            await session.commit()
        return user

    return active_user
