"""RIMBA: blind clip features and the admin report."""

import csv
import io

from fastapi.testclient import TestClient

from rimba import api, schemas
from rimba.report import score_class

URL = "/api/v1/annotation_tasks/"
BLIND = {
    "rimba_metode": 1.0,
    "rimba_skor": 0.437,
    "rimba_sumber": 1.0,
    "rimba_skor_lain": 0.21,
    "rimba_kolam": 37.0,
}


async def _admin_cookies(client, session):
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
    assert r.status_code == 204
    name, value = r.headers["set-cookie"].split(";")[0].split("=")
    return {name: value}


async def _setup(session, clip, sound_event_annotation):
    for name, value in BLIND.items():
        await api.features.get_or_create(session, name=name)
        clip = await api.clips.add_feature(
            session, clip, schemas.Feature(name=name, value=value)
        )
    await api.features.get_or_create(session, name="duration_x")
    clip = await api.clips.add_feature(
        session, clip, schemas.Feature(name="duration_x", value=6.0)
    )
    tag = await api.tags.get_or_create(
        session, key="species", value="Great Argus"
    )
    await api.sound_event_annotations.add_tag(
        session, sound_event_annotation, tag
    )
    await session.commit()


def _names(payload):
    return {f["name"] for f in payload["clip"]["features"]}


async def test_blind_features(
    client: TestClient,
    cookies: dict[str, str],
    session,
    clip: schemas.Clip,
    sound_event_annotation: schemas.SoundEventAnnotation,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    await _setup(session, clip, sound_event_annotation)
    admin = await _admin_cookies(client, session)
    params = {"annotation_task_uuid": str(annotation_task.uuid)}

    # annotators (and anyone not logged in) never get the rimba_* features
    for c in (cookies, {}):
        r = client.get(
            URL + "detail/clip_annotation/", params=params, cookies=c
        )
        assert r.status_code == 200, r.text
        assert "duration_x" in _names(r.json()) and not any(
            n.startswith("rimba_") for n in _names(r.json())
        )
        r = client.get("/api/v1/clips/", params={"limit": 10}, cookies=c)
        assert r.status_code == 200, r.text
        assert "rimba_" not in r.text
        # filtering by a blind feature would reveal it too
        r = client.get(
            "/api/v1/clips/",
            params={"feature__name": "rimba_metode", "feature__gt": 0.5},
            cookies=c,
        )
        assert r.status_code == 403
    r = client.post(
        URL + "claim/",
        params={"annotation_project_uuid": str(annotation_project.uuid)},
        cookies=cookies,
    )
    assert r.status_code == 200 and "rimba_" not in r.text

    # the admin sees them
    r = client.get(
        URL + "detail/clip_annotation/", params=params, cookies=admin
    )
    assert r.status_code == 200, r.text
    assert set(BLIND) <= _names(r.json())


async def test_report(
    client: TestClient,
    cookies: dict[str, str],
    session,
    clip: schemas.Clip,
    sound_event_annotation: schemas.SoundEventAnnotation,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    await _setup(session, clip, sound_event_annotation)
    admin = await _admin_cookies(client, session)
    project = {"annotation_project_uuid": str(annotation_project.uuid)}

    # annotators cannot read the report
    assert (
        client.get(
            URL + "report/", params=project, cookies=cookies
        ).status_code
        == 403
    )
    assert (
        client.get(
            URL + "report/csv/", params=project, cookies=cookies
        ).status_code
        == 403
    )

    r = client.get(URL + "report/", params=project, cookies=admin)
    assert r.status_code == 200, r.text
    rep = r.json()
    assert (rep["total"], rep["answered"]) == (1, 0)
    assert rep["strata"] == [
        dict(
            species="Great Argus",
            metode="beam",
            kelas=0.4,
            total=1,
            answered=0,
        )
    ]

    # an annotator answers "tidak" and leaves a note
    r = client.post(URL + "claim/", params=project, cookies=cookies)
    task = r.json()["task"]["uuid"]
    r = client.post(
        URL + "answer/",
        params={
            "annotation_task_uuid": task,
            "value": "tidak",
            "true_species": "bukan burung",
            "listen_band": "1200-3400",
            "listen_time": "1.5-4.2",
        },
        cookies=cookies,
    )
    assert r.status_code == 200, r.text
    ca = client.get(
        URL + "detail/clip_annotation/",
        params={"annotation_task_uuid": task},
        cookies=cookies,
    ).json()
    r = client.post(
        "/api/v1/clip_annotations/detail/notes/",
        params={"clip_annotation_uuid": ca["uuid"]},
        json={"message": "suara terpotong", "is_issue": False},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text

    rep = client.get(URL + "report/", params=project, cookies=admin).json()
    assert rep["answered"] == 1
    assert rep["strata"][0]["answered"] == 1
    s = rep["summary"][0]
    assert (
        s["species"],
        s["metode"],
        s["ya"],
        s["tidak"],
        s["tidak_yakin"],
    ) == ("Great Argus", "beam", 0, 1, 0)
    assert s["precision"] == 0 and s["unsure_flag"] is False
    # the precision-by-score chart gets the answered 2a clip with its score
    [pt] = rep["points"]
    assert pt[0:2] == ["Great Argus", "beam"] and pt[3:] == [
        0.4,
        "tidak",
        0.21,
    ]
    assert 0.4 <= pt[2] < 0.45
    assert rep["pools"] == [["Great Argus", "beam", 0.4, 37]]
    assert rep["heard"][0]["fixed"]["bukan burung"] == 1
    assert rep["notes"][0]["message"] == "suara terpotong"
    assert rep["annotators"][0]["annotator"] == "test"
    assert rep["annotators"][0]["median_seconds"] is not None
    # the answer came after a filtered "Dengar pilihan" playback
    assert rep["filtered"] == {"ya": 0, "tidak": 1, "tidak yakin": 0}
    assert s["filtered"] == 1 and rep["annotators"][0]["filtered"] == 1

    r = client.get(URL + "report/csv/", params=project, cookies=admin)
    assert r.status_code == 200
    rows = list(csv.DictReader(io.StringIO(r.text.lstrip("﻿"))))
    assert len(rows) == 1
    row = rows[0]
    assert (row["species"], row["metode"], row["kelas"], row["sumber"]) == (
        "Great Argus",
        "beam",
        "0.4",
        "2a",
    )
    assert (row["jawaban"], row["spesies_benar"], row["catatan"]) == (
        "tidak",
        "bukan burung",
        "suara terpotong",
    )
    assert row["filter_dengar"] == "1200-3400 Hz; 1.50-4.20 s"
    assert (
        row["filter_low_hz"],
        row["filter_high_hz"],
        row["filter_start_s"],
        row["filter_end_s"],
    ) == ("1200", "3400", "1.5", "4.2")


def test_score_class():
    assert score_class(0.1) == 0.1
    assert score_class(0.149) == 0.1
    assert score_class(0.15) == 0.15
    assert score_class(0.95) == 0.95
    assert score_class(1.0) == 0.95
    assert score_class(0.09) is None
    assert score_class(None) is None


async def test_accounts_last_access(
    client: TestClient,
    cookies: dict[str, str],
    session,
    annotation_project: schemas.AnnotationProject,
):
    await api.users.create(
        session,
        username="never",
        password="password",
        email="never@rimba.com",
        is_active=True,
    )
    await session.commit()
    admin = await _admin_cookies(client, session)
    project = {"annotation_project_uuid": str(annotation_project.uuid)}

    # an ordinary request by the logged-in annotator keeps last access set
    assert client.get(URL, params=project, cookies=cookies).status_code == 200

    r = client.get(URL + "report/", params=project, cookies=admin)
    assert r.status_code == 200
    accounts = {a["username"]: a for a in r.json()["accounts"]}
    assert "admin" not in accounts  # admins are not listed
    assert accounts["test"]["last_login"] is not None
    assert accounts["test"]["last_seen"] >= accounts["test"]["last_login"]
    assert accounts["never"]["last_login"] is None
    assert accounts["never"]["last_seen"] is None
