"""RIMBA: no self-registration; only a logged-in admin can create accounts."""

from fastapi.testclient import TestClient

from rimba import api

URL = "/api/v1/auth/register"


def _new(username):
    return {"username": username, "email": f"{username}@rimba.com", "password": "pw-" + username + "-123"}


async def test_register_closed(client: TestClient, cookies: dict[str, str], session):
    # anonymous and ordinary annotators cannot create accounts
    assert client.post(URL, json=_new("intruder")).status_code == 403
    assert client.post(URL, json=_new("intruder2"), cookies=cookies).status_code == 403

    # a logged-in admin can, and the new account logs in as an annotator
    await api.users.create(session, username="admin", password="password",
                           email="admin@rimba.com", is_active=True, is_superuser=True)
    await session.commit()
    r = client.post("/api/v1/auth/login", data={"username": "admin", "password": "password"})
    name, value = r.headers["set-cookie"].split(";")[0].split("=")
    r = client.post(URL, json=_new("wcs2"), cookies={name: value})
    assert r.status_code == 201, r.text
    assert r.json()["is_superuser"] is False
    r = client.post("/api/v1/auth/login", data={"username": "wcs2", "password": "pw-wcs2-123"})
    assert r.status_code == 204

    # existing logins still work
    r = client.post("/api/v1/auth/login", data={"username": "test", "password": "password"})
    assert r.status_code == 204
