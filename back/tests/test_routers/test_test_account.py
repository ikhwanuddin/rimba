"""RIMBA: a test account (is_test) is invisible to the real annotators.

Its answers, badges and notes do not show up in their progress, suggestions or
the admin Report, and a real annotator taking the clip removes them.
"""

from fastapi.testclient import TestClient

from rimba import api, schemas

URL = "/api/v1/annotation_tasks/"
NOTES = "/api/v1/clip_annotations/detail/notes/"


async def _login(client, session, username, **kwargs):
    await api.users.create(
        session,
        username=username,
        password="password",
        email=f"{username}@rimba.com",
        is_active=True,
        **kwargs,
    )
    await session.commit()
    r = client.post(
        "/api/v1/auth/login",
        data={"username": username, "password": "password"},
    )
    assert r.status_code == 204
    name, value = r.headers["set-cookie"].split(";")[0].split("=")
    return {name: value}


async def test_test_account(
    client: TestClient,
    cookies: dict[str, str],
    session,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    admin = await _login(client, session, "admin", is_superuser=True)
    uji = await _login(client, session, "uji")
    accounts = client.get("/api/v1/users/accounts/", cookies=admin).json()
    uid = next(a["id"] for a in accounts if a["username"] == "uji")
    assert next(a for a in accounts if a["username"] == "uji")["test"] is False

    # only the admin sets the flag, and not on an admin
    flag = f"/api/v1/users/accounts/{uid}/test/"
    assert (
        client.patch(flag, params={"value": True}, cookies=uji).status_code
        == 403
    )
    r = client.patch(flag, params={"value": True}, cookies=admin)
    assert r.status_code == 200, r.text
    assert r.json()["test"] is True
    assert client.get("/api/v1/users/me", cookies=uji).json()["is_test"]
    # an annotator cannot switch it off on their own account
    client.patch("/api/v1/users/me", json={"is_test": False}, cookies=uji)
    assert client.get("/api/v1/users/me", cookies=uji).json()["is_test"]

    project = {"annotation_project_uuid": str(annotation_project.uuid)}
    r = client.post(URL + "claim/", params=project, cookies=uji)
    task = r.json()["task"]["uuid"]
    r = client.post(
        URL + "answer/",
        params={
            "annotation_task_uuid": task,
            "value": "tidak",
            "true_species": "Uji Monarch",
        },
        cookies=uji,
    )
    assert r.status_code == 200, r.text
    ca = client.get(
        URL + "detail/clip_annotation/",
        params={"annotation_task_uuid": task},
        cookies=uji,
    ).json()["uuid"]
    r = client.post(
        NOTES,
        params={"clip_annotation_uuid": ca},
        json={"message": "catatan uji", "is_issue": False},
        cookies=uji,
    )
    assert r.status_code == 200, r.text

    # the test account sees its own work ...
    mine = client.get(URL + "progress/", params=project, cookies=uji).json()
    assert mine["done_by_me"] == 1 and mine["by_user"]["uji"] == 1
    assert mine["remaining"] == 1 and mine["answers"]["tidak"] == 0
    # ... the annotators do not
    p = client.get(URL + "progress/", params=project, cookies=cookies).json()
    assert "uji" not in p["by_user"] and p["remaining"] == 1
    assert p["today_total"] == 0 and p["answers"]["tidak"] == 0
    r = client.get(
        URL + "recent/",
        params={**project, "key": "spesies_benar"},
        cookies=cookies,
    )
    assert r.json()["team"] == []
    rep = client.get(URL + "report/", params=project, cookies=admin).json()
    assert rep["answered"] == 0
    assert "uji" not in {a["username"] for a in rep["accounts"]}
    csv = client.get(URL + "report/csv/", params=project, cookies=admin).text
    assert "Uji Monarch" not in csv and "catatan uji" not in csv

    # an annotator gets the clip, clean
    r = client.post(URL + "claim/", params=project, cookies=cookies)
    assert r.json()["task"]["uuid"] == task
    assert r.json()["remaining"] == 1
    clip = client.get(
        URL + "detail/clip_annotation/",
        params={"annotation_task_uuid": task},
        cookies=cookies,
    ).json()
    assert clip["tags"] == [] and clip["notes"] == []
    # the test account lost it
    r = client.post(
        URL + "answer/",
        params={"annotation_task_uuid": task, "value": "ya"},
        cookies=uji,
    )
    assert r.status_code == 409
    r = client.post(
        URL + "answer/",
        params={"annotation_task_uuid": task, "value": "ya"},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text
    r = client.post(URL + "claim/", params=project, cookies=uji)
    assert r.json()["task"] is None and r.json()["remaining"] == 0

    # the flag only changes on accounts without answers
    me = next(
        a["id"]
        for a in client.get("/api/v1/users/accounts/", cookies=admin).json()
        if a["username"] == "test"
    )
    r = client.patch(
        f"/api/v1/users/accounts/{me}/test/",
        params={"value": True},
        cookies=admin,
    )
    assert r.status_code == 409
    r = client.patch(flag, params={"value": False}, cookies=admin)
    assert r.status_code == 200  # its only answer was removed


async def test_register_test_account(
    client: TestClient, cookies: dict[str, str], session
):
    admin = await _login(client, session, "admin", is_superuser=True)
    r = client.post(
        "/api/v1/users/accounts/",
        json={
            "username": "wcs4",
            "email": "wcs4@rimba.com",
            "password": "kata-sandi-uji-1",
            "is_test": True,
        },
        cookies=admin,
    )
    assert r.status_code == 201, r.text
    assert r.json()["is_test"] is True
