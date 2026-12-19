"""RIMBA: answer endpoint with reason ("tidak yakin") and true species ("tidak")."""

from fastapi.testclient import TestClient

from rimba import api, schemas

URL = "/api/v1/annotation_tasks/"


async def _setup(session, annotation_project, annotation_task):
    for v in ("Moustached Babbler", "Rufous-crowned Babbler"):
        tag = await api.tags.get_or_create(session, key="species", value=v)
        annotation_project = await api.annotation_projects.add_tag(
            session, annotation_project, tag
        )
    await session.commit()
    return annotation_project


def _claim(client, cookies, project):
    r = client.post(
        URL + "claim/",
        params={"annotation_project_uuid": str(project.uuid)},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text
    return r.json()["task"]["uuid"]


def _answer(client, cookies, task, **params):
    return client.post(
        URL + "answer/",
        params={"annotation_task_uuid": task, **params},
        cookies=cookies,
    )


def _tags(client, cookies, task):
    r = client.get(
        URL + "detail/clip_annotation/",
        params={"annotation_task_uuid": task},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text
    return {(t["key"], t["value"]) for t in r.json()["tags"]}


async def test_answers(
    client: TestClient,
    cookies: dict[str, str],
    session,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    project = await _setup(session, annotation_project, annotation_task)
    task = _claim(client, cookies, project)

    # "tidak yakin" needs a reason: a fixed choice or the annotator's own words
    assert (
        _answer(client, cookies, task, value="tidak yakin").status_code == 422
    )
    assert (
        _answer(
            client, cookies, task, value="tidak yakin", reason="   "
        ).status_code
        == 422
    )
    assert (
        _answer(
            client, cookies, task, value="tidak yakin", reason="x" * 201
        ).status_code
        == 422
    )
    r = _answer(client, cookies, task, value="tidak yakin", reason="samar")
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {
        ("jawaban", "tidak yakin"),
        ("alasan", "samar"),
    }
    r = _answer(
        client, cookies, task, value="tidak yakin", reason="  hujan   deras "
    )
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {
        ("jawaban", "tidak yakin"),
        ("alasan", "hujan deras"),
    }

    # "tidak" needs what was heard; changing to it drops the reason
    assert _answer(client, cookies, task, value="tidak").status_code == 422
    r = _answer(
        client,
        cookies,
        task,
        value="tidak",
        true_species="Rufous-crowned Babbler",
    )
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {
        ("jawaban", "tidak"),
        ("spesies_benar", "Rufous-crowned Babbler"),
    }

    # a typed species outside the project list and the fixed choices are kept as given
    for heard in (
        "Black-naped Monarch",
        "bukan burung",
        "tidak tahu",
        "tidak ada suara",
    ):
        r = _answer(client, cookies, task, value="tidak", true_species=heard)
        assert r.status_code == 200, r.text
        assert _tags(client, cookies, task) == {
            ("jawaban", "tidak"),
            ("spesies_benar", heard),
        }

    # "ya" clears both extras; a reason sent with "ya" is ignored
    r = _answer(
        client,
        cookies,
        task,
        value="ya",
        reason="samar",
        true_species="Black-naped Monarch",
    )
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {("jawaban", "ya")}


async def test_listen_band(
    client: TestClient,
    cookies: dict[str, str],
    session,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    """RIMBA: the band of the last filtered "Dengar pilihan" playback goes with the answer."""
    project = await _setup(session, annotation_project, annotation_task)
    task = _claim(client, cookies, project)
    for bad in ("3400-1200", "1200", "a-b", "1200-1200", "1-123456"):
        assert (
            _answer(
                client, cookies, task, value="ya", listen_band=bad
            ).status_code
            == 422
        )
    r = _answer(client, cookies, task, value="ya", listen_band="1200-3400")
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {
        ("jawaban", "ya"),
        ("filter_dengar", "1200-3400 Hz"),
    }
    # answering again without the filter keeps the band; a new band replaces it
    assert (
        _answer(
            client, cookies, task, value="tidak", true_species="tidak tahu"
        ).status_code
        == 200
    )
    assert ("filter_dengar", "1200-3400 Hz") in _tags(client, cookies, task)
    assert (
        _answer(
            client, cookies, task, value="ya", listen_band="500-2000"
        ).status_code
        == 200
    )
    assert _tags(client, cookies, task) == {
        ("jawaban", "ya"),
        ("filter_dengar", "500-2000 Hz"),
    }
    # with the box's time span
    for band, span in (
        ("500-2000", "3-1"),
        ("500-2000", "x-2"),
        (None, "1-2"),
        ("500-2000", "1.2345-2"),
    ):
        params = {"listen_time": span} | (
            {"listen_band": band} if band else {}
        )
        assert (
            _answer(client, cookies, task, value="ya", **params).status_code
            == 422
        )
    r = _answer(
        client,
        cookies,
        task,
        value="ya",
        listen_band="2000-4000",
        listen_time="1.2-3.45",
    )
    assert r.status_code == 200, r.text
    assert ("filter_dengar", "2000-4000 Hz; 1.20-3.45 s") in _tags(
        client, cookies, task
    )


async def test_recent(
    client: TestClient,
    cookies: dict[str, str],
    session,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    project = await _setup(session, annotation_project, annotation_task)
    task = _claim(client, cookies, project)
    params = {"annotation_project_uuid": str(project.uuid)}
    for heard in ("Black-naped Monarch", "bukan burung", "Great Argus"):
        assert (
            _answer(
                client, cookies, task, value="tidak", true_species=heard
            ).status_code
            == 200
        )
    r = client.get(
        URL + "recent/",
        params={**params, "key": "spesies_benar"},
        cookies=cookies,
    )
    assert r.status_code == 200, r.text
    # one clip keeps only its latest answer; fixed choices are left out
    assert r.json() == {"mine": ["Great Argus"], "team": []}
    assert (
        _answer(
            client, cookies, task, value="tidak yakin", reason="hujan"
        ).status_code
        == 200
    )
    r = client.get(
        URL + "recent/", params={**params, "key": "alasan"}, cookies=cookies
    )
    assert r.json() == {"mine": ["hujan"], "team": []}
    r = client.get(
        URL + "recent/", params={**params, "key": "jawaban"}, cookies=cookies
    )
    assert r.status_code == 422


async def test_mine(
    client: TestClient,
    cookies: dict[str, str],
    session,
    annotation_project: schemas.AnnotationProject,
    annotation_task: schemas.AnnotationTask,
):
    """RIMBA: an annotator's own answers, for looking back and correcting."""
    project = await _setup(session, annotation_project, annotation_task)
    params = {"annotation_project_uuid": str(project.uuid)}
    r = client.get(URL + "mine/", params=params, cookies=cookies)
    assert r.status_code == 200, r.text
    assert r.json() == []

    task = _claim(client, cookies, project)
    assert (
        _answer(
            client, cookies, task, value="tidak yakin", reason="samar"
        ).status_code
        == 200
    )
    r = client.get(URL + "mine/", params=params, cookies=cookies)
    assert r.status_code == 200, r.text
    [row] = r.json()
    assert row["task_uuid"] == task
    assert (
        row["answer"],
        row["reason"],
        row["true_species"],
        row["notes"],
    ) == ("tidak yakin", "samar", None, 0)

    # a corrected answer replaces the old one in the list
    assert (
        _answer(
            client, cookies, task, value="tidak", true_species="Great Argus"
        ).status_code
        == 200
    )
    [row] = client.get(URL + "mine/", params=params, cookies=cookies).json()
    assert (row["answer"], row["reason"], row["true_species"]) == (
        "tidak",
        None,
        "Great Argus",
    )

    # the dashboard knows the annotator's display name
    r = client.get(URL + "progress/", params=params, cookies=cookies)
    assert r.status_code == 200, r.text
    p = r.json()
    assert set(p["names"]) == set(p["by_user"])
    assert sum(p["by_user"].values()) == 1
    # the admin heat map: two-hour blocks (WIB) that add up to each day
    assert len(p["by_slot"]) == len(p["days"])
    assert all(len(day) == 12 for day in p["by_slot"])
    assert [sum(day) for day in p["by_slot"]] == p["by_day"]
    assert [sum(day) for day in p["my_by_slot"]] == p["my_by_day"]
    assert sum(p["my_by_day"]) == 1
