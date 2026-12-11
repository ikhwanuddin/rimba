"""Module containing the router for the Auth."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select

from rimba import models
from rimba.report import _utc
from rimba.routes.dependencies.auth import get_users_api
from rimba.routes.dependencies.session import Session
from rimba.routes.dependencies.settings import RimbaSettings
from rimba.routes.dependencies.users import UserManager, get_user_manager
from rimba.schemas.users import User, UserCreate, UserUpdate

__all__ = [
    "get_users_router",
]


def get_users_router(settings: RimbaSettings) -> APIRouter:
    users_router = APIRouter()

    fastapi_users = get_users_api(settings)

    admin = fastapi_users.current_user(active=True, superuser=True)

    # RIMBA: the admin's account list (Kelola -> Akun). Declared before the
    # fastapi-users routes so "/accounts/" is not read as a user id. Accounts
    # are created with POST /auth/register and changed with PATCH /users/{id}
    # (both admin only); there is no delete, an account is switched off.
    @users_router.get("/accounts/")
    async def list_accounts(
        session: Session,
        _: Annotated[models.User, Depends(admin)],
    ) -> list[dict]:
        users = (
            await session.execute(
                select(models.User).order_by(
                    models.User.is_superuser, models.User.username
                )
            )
        ).scalars()

        def iso(t):
            return _utc(t).isoformat() if t else None

        return [
            dict(
                id=str(u.id),
                username=u.username,
                name=u.name,
                email=u.email,
                active=u.is_active,
                admin=u.is_superuser,
                created=iso(u.created_on),
                last_login=iso(u.last_login_on),
                last_seen=iso(u.last_seen_on),
            )
            for u in users
        ]

    users_router.include_router(
        fastapi_users.get_users_router(User, UserUpdate)
    )

    @users_router.post("/first/", response_model=User)
    async def create_first_user(
        data: UserCreate,
        user_manager: Annotated[UserManager, Depends(get_user_manager)],
    ):
        """Create the first user."""
        if await user_manager.user_db.has_user():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="A first user has already been created.",
            )

        # This is the first user, so make them an admin
        data.is_superuser = True

        return await user_manager.create(data, safe=True)

    return users_router
