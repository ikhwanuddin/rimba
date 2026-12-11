"""RIMBA: finished "what's new" introductions per account."""

from fastapi.testclient import TestClient

from rimba import api

URL = "/api/v1/feature_intros/"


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

    r = client.post(URL, params={"feature": "dengar-pilihan"}, cookies=cookies)
    assert r.status_code == 200, r.text
    assert r.json() == ["dengar-pilihan"]
    # idempotent
    assert client.post(
        URL, params={"feature": "dengar-pilihan"}, cookies=cookies
    ).json() == ["dengar-pilihan"]
    assert client.post(
        URL, params={"feature": "fitur-2"}, cookies=cookies
    ).json() == ["dengar-pilihan", "fitur-2"]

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
