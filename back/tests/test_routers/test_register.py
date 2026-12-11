"""RIMBA: no self-registration; only a logged-in admin can create accounts."""

from fastapi.testclient import TestClient

from rimba import api

URL = "/api/v1/auth/register"


def _new(username):
    return {
        "username": username,
        "email": f"{username}@rimba.com",
        "password": "pw-" + username + "-123",
    }


async def test_register_closed(
    client: TestClient, cookies: dict[str, str], session
):
    # anonymous and ordinary annotators cannot create accounts
    assert client.post(URL, json=_new("intruder")).status_code == 403
    assert (
        client.post(URL, json=_new("intruder2"), cookies=cookies).status_code
        == 403
    )

    # a logged-in admin can, and the new account logs in as an annotator
    await api.users.create(
        session,
        username="admin",
        password="password",
        email="admin@rimba.com",
        is_active=True,
        is_superuser=True,
    )
    await session.commit()
    r = client.post(
        "/api/v1/auth/login",
        data={"username": "admin", "password": "password"},
    )
    name, value = r.headers["set-cookie"].split(";")[0].split("=")
    r = client.post(URL, json=_new("wcs2"), cookies={name: value})
    assert r.status_code == 201, r.text
    assert r.json()["is_superuser"] is False
    r = client.post(
        "/api/v1/auth/login",
        data={"username": "wcs2", "password": "pw-wcs2-123"},
    )
    assert r.status_code == 204

    # existing logins still work
    r = client.post(
        "/api/v1/auth/login", data={"username": "test", "password": "password"}
    )
    assert r.status_code == 204


async def test_admin_accounts(
    client: TestClient, cookies: dict[str, str], session
):
    """Kelola -> Akun: list, create, refuse duplicates and short passwords, switch off."""
    await api.users.create(
        session,
        username="admin",
        password="password",
        email="admin@rimba.com",
        is_active=True,
        is_superuser=True,
    )
    await session.commit()
    r = client.post(
        "/api/v1/auth/login",
        data={"username": "admin", "password": "password"},
    )
    name, value = r.headers["set-cookie"].split(";")[0].split("=")
    admin = {name: value}

    # only admins see the list
    assert (
        client.get("/api/v1/users/accounts/", cookies=cookies).status_code
        == 403
    )
    r = client.get("/api/v1/users/accounts/", cookies=admin)
    assert r.status_code == 200
    rows = {a["username"]: a for a in r.json()}
    assert rows["admin"]["admin"] is True and rows["test"]["admin"] is False
    assert r.json()[-1]["admin"] is True  # annotators first, admins last

    new = {
        "username": "wcs4",
        "name": "Uji",
        "email": "wcs4@rimba.com",
        "password": "panjang-sekali",
    }
    assert client.post(URL, json=new, cookies=admin).status_code == 201
    # same username again (other email) is a clean 400, not a server error
    r = client.post(
        URL, json={**new, "email": "lain@rimba.com"}, cookies=admin
    )
    assert r.status_code == 400
    assert r.json()["detail"] == "REGISTER_USER_ALREADY_EXISTS"
    r = client.post(
        URL, json={**_new("wcs5"), "password": "pendek"}, cookies=admin
    )
    assert r.status_code == 400
    assert r.json()["detail"]["code"] == "REGISTER_INVALID_PASSWORD"

    # admin resets the password and switches the account off
    uid = {
        a["username"]: a
        for a in client.get("/api/v1/users/accounts/", cookies=admin).json()
    }["wcs4"]["id"]
    r = client.patch(
        f"/api/v1/users/{uid}",
        json={"password": "sandi-baru-123"},
        cookies=admin,
    )
    assert r.status_code == 200, r.text
    r = client.post(
        "/api/v1/auth/login",
        data={"username": "wcs4", "password": "sandi-baru-123"},
    )
    assert r.status_code == 204
    r = client.patch(
        f"/api/v1/users/{uid}", json={"is_active": False}, cookies=admin
    )
    assert r.status_code == 200
    r = client.post(
        "/api/v1/auth/login",
        data={"username": "wcs4", "password": "sandi-baru-123"},
    )
    assert r.status_code == 400
