"""RIMBA: repeated clips for inter-annotator agreement (rimba.replicates)."""

from fastapi.testclient import TestClient
from sqlalchemy import select

from rimba import api, models, replicates, schemas
from rimba.replicates import REPLICATE_FEATURE, queue_order

URL = "/api/v1/annotation_tasks/"


def test_queue_order(monkeypatch):
    # fewer tasks than GAP: the repeat goes after every original
    assert queue_order([1, 2, 3, 9], {9: 1}) == [1, 2, 3, 9]
    monkeypatch.setattr(replicates, "GAP", 1)
    assert queue_order([1, 2, 3, 4, 9], {9: 1}) == [1, 2, 9, 3, 4]
    assert queue_order([1, 2, 3], {}) == [1, 2, 3]


async def _login(client, session, username, superuser=False):
    await api.users.create(
        session,
        username=username,
        password="password",
        email=f"{username}@rimba.com",
        is_active=True,
        is_superuser=superuser,
    )
    await session.commit()
    r = client.post(
        "/api/v1/auth/login",
        data={"username": username, "password": "password"},
    )
    assert r.status_code == 204
    name, value = r.headers["set-cookie"].split(";")[0].split("=")
    return {name: value}


async def _task(session, project, recording, start, end):
    clip = await api.clips.create(
        session, recording=recording, start_time=start, end_time=end
    )
    ca = await api.clip_annotations.create(session, clip=clip)
    task = await api.annotation_tasks.create(
        session,
        annotation_project=project,
        clip=clip,
        clip_annotation_id=ca.id,
    )
    await session.commit()
    return clip, task


def _claim(client, cookies, project):
    r = client.post(
        URL + "claim/",
        params={"annotation_project_uuid": str(project.uuid)},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text
    return r.json()


def _answer(client, cookies, task, **params):
    r = client.post(
        URL + "answer/",
        params={"annotation_task_uuid": task, **params},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text


async def test_repeats(
    client: TestClient,
    session,
    recording: schemas.Recording,
    annotation_project: schemas.AnnotationProject,
):
    project = annotation_project
    clip_a, a = await _task(session, project, recording, 0.0, 0.5)
    _, b = await _task(session, project, recording, 0.5, 1.0)
    clip_r, rep = await _task(session, project, recording, 0.0, 0.5 - 1e-6)
    a_id = await session.scalar(
        select(models.Clip.id).where(models.Clip.uuid == clip_a.uuid)
    )
    await api.features.get_or_create(session, name=REPLICATE_FEATURE)
    await api.clips.add_feature(
        session,
        clip_r,
        schemas.Feature(name=REPLICATE_FEATURE, value=float(a_id)),
    )
    await session.commit()
    u1 = await _login(client, session, "satu")
    u2 = await _login(client, session, "dua")
    admin = await _login(client, session, "admin", superuser=True)

    # the queue: original a, b, then the repeat (fewer tasks than GAP)
    c = _claim(client, u1, project)
    assert (c["task"]["uuid"], c["total"]) == (str(a.uuid), 3)
    _answer(client, u1, str(a.uuid), value="ya")
    assert _claim(client, u1, project)["task"]["uuid"] == str(b.uuid)
    # holding b, u1 gets b again
    assert _claim(client, u1, project)["task"]["uuid"] == str(b.uuid)
    _answer(client, u1, str(b.uuid), value="ya")
    # the repeat of a clip u1 answered never goes to u1
    c = _claim(client, u1, project)
    assert c["task"] is None and c["remaining"] == 1

    # u2 gets the repeat, blind: no answer of u1 on it
    assert _claim(client, u2, project)["task"]["uuid"] == str(rep.uuid)
    r = client.get(
        URL + "detail/clip_annotation/",
        params={"annotation_task_uuid": str(rep.uuid)},
        cookies=u2,
    )
    assert r.status_code == 200 and r.json()["tags"] == []
    # the blind feature is hidden from annotators
    r = client.get(
        URL + "detail/",
        params={"annotation_task_uuid": str(rep.uuid)},
        cookies=u2,
    )
    assert REPLICATE_FEATURE not in r.text
    _answer(client, u2, str(rep.uuid), value="tidak yakin", reason="samar")

    r = client.get(
        URL + "report/",
        params={"annotation_project_uuid": str(project.uuid)},
        cookies=admin,
    )
    assert r.status_code == 200, r.text
    out = r.json()
    # the repeat stays out of the main numbers
    assert (out["total"], out["answered"]) == (2, 2)
    assert out["answers"] == {"ya": 2, "tidak": 0, "tidak yakin": 0}
    assert out["repeats"] == {"total": 1, "answered": 1}
    assert out["pairs"] == [
        ["?", "?", None, "ya", "tidak yakin", "satu", "dua"]
    ]
    # but counts as work of its annotator
    assert {a["annotator"]: a["answers"] for a in out["annotators"]} == {
        "satu": 2,
        "dua": 1,
    }
    # the CSV keeps every row, the repeat with the original's task uuid
    r = client.get(
        URL + "report/csv/",
        params={"annotation_project_uuid": str(project.uuid)},
        cookies=admin,
    )
    assert r.status_code == 200
    assert str(a.uuid) in [
        line.split(",")[-1].strip() for line in r.text.splitlines()
    ]
