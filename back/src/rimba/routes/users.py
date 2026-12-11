"""Module containing the router for the Auth."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi_users import exceptions
from fastapi_users.router.common import ErrorCode
from soundevent.data import AnnotationState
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
    # are created with POST /users/accounts/ and changed with PATCH
    # /users/{id} (both admin only); there is no delete, an account is
    # switched off.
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
                test=u.is_test,
                created=iso(u.created_on),
                last_login=iso(u.last_login_on),
                last_seen=iso(u.last_seen_on),
            )
            for u in users
        ]

    @users_router.post("/accounts/", response_model=User, status_code=201)
    async def create_account(
        data: UserCreate,
        user_manager: Annotated[UserManager, Depends(get_user_manager)],
        _: Annotated[models.User, Depends(admin)],
    ):
        """Create an annotator (or test) account.

        Same as POST /auth/register, under another path: the public
        Cloudflare tunnel answers 404 for /auth/register (a guard from before
        registration needed an admin), so Kelola -> Akun uses this one. The
        error details match the register route, so the form reads them alike.
        """
        try:
            return await user_manager.create(data, safe=True)
        except exceptions.UserAlreadyExists:
            raise HTTPException(
                400, ErrorCode.REGISTER_USER_ALREADY_EXISTS
            ) from None
        except exceptions.InvalidPasswordException as e:
            raise HTTPException(
                400,
                {
                    "code": ErrorCode.REGISTER_INVALID_PASSWORD,
                    "reason": e.reason,
                },
            ) from None

    @users_router.patch("/accounts/{user_id}/test/")
    async def set_test(
        session: Session,
        user_id: UUID,
        value: bool,
        _: Annotated[models.User, Depends(admin)],
    ) -> dict:
        """Mark an annotator account as a test account, or back.

        Only for an account without answers: otherwise real answers would be
        hidden (and later removed), or test answers would count as real ones.
        Not part of PATCH /users/{id}, where an annotator could set it on
        their own account through /users/me.
        """
        user = await session.get(models.User, user_id)
        if user is None:
            raise HTTPException(404, "Akun tidak ditemukan.")
        if user.is_superuser:
            raise HTTPException(422, "Akun admin tidak bisa jadi akun uji.")
        B = models.AnnotationStatusBadge
        answered = await session.scalar(
            select(B.id)
            .where(
                B.user_id == user.id,
                B.state == AnnotationState.completed,
            )
            .limit(1)
        )
        if answered is not None and user.is_test != value:
            raise HTTPException(
                409,
                "Akun ini sudah punya jawaban, jadi tanda akun uji tidak bisa diubah.",
            )
        user.is_test = value
        await session.commit()
        return dict(id=str(user.id), test=user.is_test)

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
