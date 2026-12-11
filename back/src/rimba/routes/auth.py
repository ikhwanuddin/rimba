"""Module containing the router for the Auth."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException

from rimba.routes.dependencies.auth import get_auth_backend, get_users_api
from rimba.schemas.users import User, UserCreate
from rimba.system.settings import Settings

__all__ = [
    "get_auth_router",
]


def get_auth_router(settings: Settings) -> APIRouter:
    auth_router = APIRouter()
    auth_backend = get_auth_backend(settings)
    fastapi_users = get_users_api(settings)
    auth_router.include_router(fastapi_users.get_auth_router(auth_backend))
    current_user = fastapi_users.current_user(active=True, optional=True)

    async def admin_only(user: Annotated[User | None, Depends(current_user)]):
        # RIMBA: no self-registration. Accounts are created by an admin who is
        # logged in (same endpoint, with the admin's cookie); everyone else,
        # logged in or not, gets 403.
        if user is None or not user.is_superuser:
            raise HTTPException(
                status_code=403, detail="Akun hanya dibuat oleh admin."
            )

    auth_router.include_router(
        fastapi_users.get_register_router(User, UserCreate),
        dependencies=[Depends(admin_only)],
    )
    auth_router.include_router(fastapi_users.get_reset_password_router())
    auth_router.include_router(fastapi_users.get_verify_router(User))
    return auth_router
