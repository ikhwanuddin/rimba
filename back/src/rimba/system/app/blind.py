"""RIMBA: keep the validation blind.

Stage 2 clips carry clip features that say where a clip comes from
(``rimba_metode``: 0 mono / 1 beam, ``rimba_skor``: BirdNET score,
``rimba_sumber``: 1 season sample / 2 unboxed beam claim). Annotators must not
see them, or they could judge a clip by its source. Many API routes answer
without asking who is logged in, so instead of changing each one, this
middleware removes every feature whose name starts with BLIND_PREFIX from JSON
responses under /api/ unless the request comes from a superuser.
"""

import datetime
import json
import time
from urllib.parse import unquote_plus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncEngine

from rimba import models
from rimba.system.database import create_async_db_engine, get_database_url
from rimba.system.settings import Settings

__all__ = ["BLIND_PREFIX", "add_blind_middleware", "strip_blind"]

BLIND_PREFIX = "rimba_"
COOKIE = "rimbaauth"
TOKEN_LIFETIME = 24 * 3600
CACHE_SECONDS = 60


def _feature_name(item) -> str | None:
    if not isinstance(item, dict):
        return None
    name = item.get("name")
    if isinstance(name, dict):  # feature_name object
        name = name.get("name")
    if name is None and isinstance(item.get("feature_name"), dict):
        name = item["feature_name"].get("name")
    return name if isinstance(name, str) else None


def strip_blind(data):
    """Return data without features named BLIND_PREFIX*, at any depth."""
    if isinstance(data, list):
        return [strip_blind(x) for x in data]
    if isinstance(data, dict):
        out = {}
        for key, value in data.items():
            if key == "features" and isinstance(value, list):
                value = [
                    x for x in value
                    if not (_feature_name(x) or "").startswith(BLIND_PREFIX)
                ]
            out[key] = strip_blind(value)
        return out
    return data


def add_blind_middleware(app: FastAPI, settings: Settings) -> None:
    engine: dict[str, AsyncEngine] = {}
    cache: dict[str, tuple[bool, float]] = {}

    async def is_admin(token: str | None) -> bool:
        if not token:
            return False
        now = time.monotonic()
        hit = cache.get(token)
        if hit and hit[1] > now:
            return hit[0]
        if "e" not in engine:
            engine["e"] = create_async_db_engine(get_database_url(settings))
        T, U = models.AccessToken, models.User
        async with engine["e"].connect() as conn:
            row = (await conn.execute(
                select(U.is_superuser, U.is_active, T.created_on)
                .join(U, U.id == T.user_id).where(T.token == token)
            )).first()
        admin = False
        if row is not None:
            superuser, active, created_on = row
            if created_on.tzinfo is None:  # stored as naive UTC
                created_on = created_on.replace(tzinfo=datetime.timezone.utc)
            age = time.time() - created_on.timestamp()
            admin = bool(superuser and active and age < TOKEN_LIFETIME)
        if len(cache) > 1000:
            cache.clear()
        cache[token] = (admin, now + CACHE_SECONDS)
        return admin

    @app.middleware("http")
    async def blind(request: Request, call_next):
        if not request.url.path.startswith("/api/"):
            return await call_next(request)
        # filtering by a blind feature (e.g. clips?feature__name=rimba_metode)
        # would reveal it too
        query = unquote_plus(request.url.query)
        if BLIND_PREFIX in query and not await is_admin(request.cookies.get(COOKIE)):
            return JSONResponse({"detail": "Forbidden"}, status_code=403)
        response = await call_next(request)
        if "application/json" not in response.headers.get("content-type", ""):
            return response
        body = b"".join([chunk async for chunk in response.body_iterator])  # type: ignore[attr-defined]
        headers = {k: v for k, v in response.headers.items() if k.lower() != "content-length"}
        if BLIND_PREFIX.encode() in body and not await is_admin(request.cookies.get(COOKIE)):
            try:
                body = json.dumps(strip_blind(json.loads(body)), ensure_ascii=False).encode()
            except ValueError:
                pass
        return Response(content=body, status_code=response.status_code,
                        headers=headers, media_type=response.media_type)
