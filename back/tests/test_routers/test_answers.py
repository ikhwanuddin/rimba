"""RIMBA: answer endpoint with reason ("tidak yakin") and true species ("tidak")."""

from fastapi.testclient import TestClient

from rimba import api, schemas

URL = "/api/v1/annotation_tasks/"


async def _setup(session, annotation_project, annotation_task):
    for v in ("Moustached Babbler", "Rufous-crowned Babbler"):
        tag = await api.tags.get_or_create(session, key="species", value=v)
        annotation_project = await api.annotation_projects.add_tag(session, annotation_project, tag)
    await session.commit()
    return annotation_project


def _claim(client, cookies, project):
    r = client.post(URL + "claim/", params={"annotation_project_uuid": str(project.uuid)}, cookies=cookies)
    assert r.status_code == 200, r.text
    return r.json()["task"]["uuid"]


def _answer(client, cookies, task, **params):
    return client.post(URL + "answer/", params={"annotation_task_uuid": task, **params}, cookies=cookies)


def _tags(client, cookies, task):
    r = client.get(URL + "detail/clip_annotation/", params={"annotation_task_uuid": task}, cookies=cookies)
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

    # "tidak yakin" without (or with an unknown) reason is refused
    assert _answer(client, cookies, task, value="tidak yakin").status_code == 422
    assert _answer(client, cookies, task, value="tidak yakin", reason="lain").status_code == 422

    r = _answer(client, cookies, task, value="tidak yakin", reason="samar")
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {("jawaban", "tidak yakin"), ("alasan", "samar")}

    # changing to "tidak" with a project species drops the reason
    r = _answer(client, cookies, task, value="tidak", true_species="Rufous-crowned Babbler")
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {("jawaban", "tidak"), ("spesies_benar", "Rufous-crowned Babbler")}

    # a species outside the project is refused; "spesies lain" is allowed
    assert _answer(client, cookies, task, value="tidak", true_species="Dodo").status_code == 422
    r = _answer(client, cookies, task, value="tidak", true_species="spesies lain")
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {("jawaban", "tidak"), ("spesies_benar", "spesies lain")}

    # "ya" clears both extras; a reason sent with "ya" is ignored
    r = _answer(client, cookies, task, value="ya", reason="samar", true_species="spesies lain")
    assert r.status_code == 200, r.text
    assert _tags(client, cookies, task) == {("jawaban", "ya")}
