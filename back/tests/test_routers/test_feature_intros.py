"""RIMBA: "what's new" introductions shown per account (twice, a day apart)."""

import datetime

from fastapi.testclient import TestClient
from sqlalchemy import update

from rimba import api, models

URL = "/api/v1/feature_intros/"


def _state(r):
    assert r.status_code == 200, r.text
    return {
        s["feature"]: (s["shown"], s["finished"], s["due"]) for s in r.json()
    }


async def test_feature_intros(
    client: TestClient, cookies: dict[str, str], session
):
    assert client.get(URL).status_code == 401
    assert client.get(URL, cookies=cookies).json() == []

    for bad in ("", "Dengar Pilihan", "a/b", "x" * 65):
        assert (
            client.post(
                URL, params={"feature": bad}, cookies=cookies
            ).status_code
            == 422
        )

    # opened by itself and closed without finishing: not due again today
    post = lambda **p: client.post(URL, params=p, cookies=cookies)  # noqa: E731
    assert _state(post(feature="dengar-pilihan")) == {
        "dengar-pilihan": (1, False, False)
    }
    # a manual replay finished: does not count as a showing
    assert _state(
        post(feature="dengar-pilihan", shown=False, finished=True)
    ) == {"dengar-pilihan": (1, True, False)}

    # the next day it is due once more, then never again
    yesterday = datetime.datetime.now(
        datetime.timezone.utc
    ) - datetime.timedelta(days=1)
    await session.execute(
        update(models.FeatureIntro).values(shown_on=yesterday)
    )
    await session.commit()
    assert _state(client.get(URL, cookies=cookies)) == {
        "dengar-pilihan": (1, True, True)
    }
    assert _state(post(feature="dengar-pilihan")) == {
        "dengar-pilihan": (2, True, False)
    }
    await session.execute(
        update(models.FeatureIntro).values(shown_on=yesterday)
    )
    await session.commit()
    assert _state(client.get(URL, cookies=cookies))["dengar-pilihan"] == (
        2,
        True,
        False,
    )

    # another account starts fresh
    await api.users.create(
        session,
        username="wcs9",
        password="password",
        email="wcs9@rimba.com",
        is_active=True,
    )
    await session.commit()
    r = client.post(
        "/api/v1/auth/login", data={"username": "wcs9", "password": "password"}
    )
    other = dict([r.headers["set-cookie"].split(";")[0].split("=")])
    assert client.get(URL, cookies=other).json() == []
