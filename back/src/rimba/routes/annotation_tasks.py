"""REST API routes for annotation tasks."""

import asyncio
import datetime
import re
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from soundevent.data import AnnotationState
from sqlalchemy import delete, func, select

from rimba import api, models, report, schemas
from rimba.filters.annotation_tasks import AnnotationTaskFilter
from rimba.filters.clips import UUIDFilter as ClipUUIDFilter
from rimba.replicates import queue_order, replicate_pairs
from rimba.routes.dependencies import Session, get_current_user_dependency
from rimba.routes.dependencies.settings import RimbaSettings
from rimba.routes.types import Limit, Offset

__all__ = [
    "get_annotation_tasks_router",
]

# RIMBA: a shared queue of clips. Each annotator takes the next clip
# nobody holds; a clip opened but not answered returns to the queue after LEASE.
# One uvicorn process serves the app, so this lock makes taking a clip atomic.
CLAIM_LOCK = asyncio.Lock()
LEASE = datetime.timedelta(minutes=30)


class Claim(BaseModel):
    """Clip given to the annotator, and progress numbers."""

    task: schemas.AnnotationTask | None
    done_by_me: int
    remaining: int
    total: int


ANSWER_KEY = "jawaban"
ANSWER_VALUES = ("ya", "tidak", "tidak yakin")
# "tidak yakin" needs a reason: one of REASON_VALUES or the annotator's own words.
# "tidak" needs what was heard instead: a species name (picked or typed) or one of
# NOT_SPECIES_VALUES, so a wrong claim can be split into another species, a sound
# that is not a bird, or no sound at all. Both are stored as clip tags beside the
# answer, so the claimed label on the box stays as it was.
REASON_KEY = "alasan"
REASON_VALUES = ("samar", "tumpang tindih", "mirip spesies lain")
TRUE_SPECIES_KEY = "spesies_benar"
# RIMBA: "Dengar pilihan" (listening selection) plays a box the annotator drew with a
# band-pass filter. The last box played before answering is kept as a clip tag
# "filter_dengar" = "<low>-<high> Hz; <start>-<end> s" (admin only; seconds in
# the recording, as on the spectrogram), so the paper can report how often the
# filter was used, on which band and time span, and compare those answers.
# Answering again without the filter keeps the box already stored.
FILTER_KEY = "filter_dengar"
LISTEN_BAND = re.compile(r"^(\d{1,5})-(\d{1,5})$")
LISTEN_TIME = re.compile(r"^(\d{1,4}(?:\.\d{1,3})?)-(\d{1,4}(?:\.\d{1,3})?)$")
NOT_SPECIES_VALUES = ("tidak tahu", "bukan burung", "tidak ada suara")
SPECIES_KEY = "species"
FREE_TEXT_MAX = 200


def _clean(text: str | None) -> str | None:
    """Collapse whitespace; None when nothing is left."""
    if text is None:
        return None
    text = " ".join(text.split())
    return text or None


class Recent(BaseModel):
    """Values typed or picked before for one answer field (newest first)."""

    mine: list[str]
    team: list[str]


class Progress(BaseModel):
    """Answered clips per annotator, and what is left (home page dashboard).

    Days are Western Indonesia Time (UTC+7), where the annotators work. by_day and
    my_by_day are the last DAYS days, oldest first.
    """

    done_by_me: int
    remaining: int
    total: int
    by_user: dict[str, int]
    today_by_me: int
    today_total: int
    by_day: list[int]
    my_by_day: list[int]
    days: list[str]
    # RIMBA: the same per two-hour block (WIB), by_slot[day][block], block
    # 0 = 00.00-02.00 ... 11 = 22.00-24.00 (home page heat map for admins)
    by_slot: list[list[int]] = []
    my_by_slot: list[list[int]] = []
    answers: dict[str, int]
    my_answers: dict[str, int]
    # username -> display name, so the dashboard can show people, not logins
    names: dict[str, str] = {}


class MyAnswer(BaseModel):
    """One clip the annotator answered (their own results list).

    Only the claimed label and the annotator's own answer: nothing that says
    where the clip comes from, so the list stays blind.
    """

    task_uuid: UUID
    answered_on: datetime.datetime
    label: list[str]
    answer: str | None
    reason: str | None
    true_species: str | None
    notes: int


WIB = datetime.timedelta(hours=7)
DAYS = 14
SLOTS = 12  # two-hour blocks per day (home page heat map)


def _naive_utc(t: datetime.datetime) -> datetime.datetime:
    return (
        t.astimezone(datetime.timezone.utc).replace(tzinfo=None)
        if t.tzinfo
        else t
    )


async def test_ids(session) -> set[UUID]:
    """RIMBA: ids of the test accounts (models.User.is_test)."""
    U = models.User
    return set(await session.scalars(select(U.id).where(U.is_test.is_(True))))


async def purge_test(session, task_id: int, tests: set[UUID]) -> bool:
    """RIMBA: remove what test accounts left on a clip a real annotator takes.

    Their badges (held, answered), the answer tags they added and their notes,
    so the clip reaches the annotator as if the test account never opened it.
    Returns whether anything was removed. The caller commits.
    """
    if not tests:
        return False
    B, CT, T = (
        models.AnnotationStatusBadge,
        models.ClipAnnotationTag,
        models.AnnotationTask,
    )
    CAN, N = models.ClipAnnotationNote, models.Note
    ca_id = await session.scalar(
        select(T.clip_annotation_id).where(T.id == task_id)
    )
    gone = (
        await session.execute(
            delete(B).where(
                B.annotation_task_id == task_id, B.user_id.in_(tests)
            )
        )
    ).rowcount
    gone += (
        await session.execute(
            delete(CT).where(
                CT.clip_annotation_id == ca_id, CT.created_by_id.in_(tests)
            )
        )
    ).rowcount
    note_ids = list(
        await session.scalars(
            select(N.id)
            .join(CAN, CAN.note_id == N.id)
            .where(CAN.clip_annotation_id == ca_id, N.created_by_id.in_(tests))
        )
    )
    if note_ids:
        await session.execute(delete(CAN).where(CAN.note_id.in_(note_ids)))
        await session.execute(delete(N).where(N.id.in_(note_ids)))
        gone += len(note_ids)
    if gone:
        api.annotation_tasks._cache.clear()
        api.clip_annotations._cache.clear()
        api.notes._cache.clear()
    return bool(gone)


def get_annotation_tasks_router(settings: RimbaSettings) -> APIRouter:
    """Get the API router for annotation tasks."""
    active_user = get_current_user_dependency(settings)

    annotation_tasks_router = APIRouter()

    @annotation_tasks_router.post(
        "/",
        response_model=list[schemas.AnnotationTask],
    )
    async def create_tasks(
        session: Session,
        annotation_project_uuid: UUID,
        clip_uuids: list[UUID],
    ):
        """Create multiple annotation tasks."""
        annotation_project = await api.annotation_projects.get(
            session,
            annotation_project_uuid,
        )
        clips, _ = await api.clips.get_many(
            session,
            limit=-1,
            filters=[
                ClipUUIDFilter(
                    isin=clip_uuids,
                ),
            ],
        )
        # Create empty clip annotations
        clip_annotations = await api.clip_annotations.create_many(
            session,
            data=[dict(clip_id=clip.id) for clip in clips],
        )
        tasks = await api.annotation_tasks.create_many_without_duplicates(
            session,
            data=[
                dict(
                    annotation_project_id=annotation_project.id,
                    clip_annotation_id=clip_annotation.id,
                    clip_id=clip_annotation.clip.id,
                )
                for clip_annotation in clip_annotations
            ],
            return_all=True,
        )
        await session.commit()
        return tasks

    @annotation_tasks_router.get(
        "/",
        response_model=schemas.Page[schemas.AnnotationTask],
    )
    async def get_tasks(
        session: Session,
        filter: Annotated[AnnotationTaskFilter, Depends(AnnotationTaskFilter)],  # type: ignore
        limit: Limit = 10,
        offset: Offset = 0,
        sort_by: str = "-created_on",
    ):
        """Get a page of annotation tasks."""
        tasks, total = await api.annotation_tasks.get_many(
            session,
            limit=limit,
            offset=offset,
            filters=[filter],
            sort_by=sort_by,
        )
        return schemas.Page(
            items=tasks,
            total=total,
            limit=limit,
            offset=offset,
        )

    @annotation_tasks_router.delete(
        "/detail/",
        response_model=schemas.AnnotationTask,
    )
    async def delete_task(
        session: Session,
        annotation_task_uuid: UUID,
    ):
        """Remove a clip from an annotation project."""
        annotation_task = await api.annotation_tasks.get(
            session,
            annotation_task_uuid,
        )
        annotation_task = await api.annotation_tasks.delete(
            session,
            annotation_task,
        )
        await session.commit()
        return annotation_task

    @annotation_tasks_router.get(
        "/detail/",
        response_model=schemas.AnnotationTask,
    )
    async def get_task(
        session: Session,
        annotation_task_uuid: UUID,
    ):
        """Get an annotation task."""
        return await api.annotation_tasks.get(session, annotation_task_uuid)

    @annotation_tasks_router.get(
        "/detail/clip_annotation/",
        response_model=schemas.ClipAnnotation,
    )
    async def get_task_annotations(
        session: Session,
        annotation_task_uuid: UUID,
    ) -> schemas.ClipAnnotation:
        """Get an annotation task."""
        annotation_task = await api.annotation_tasks.get(
            session,
            annotation_task_uuid,
        )

        return await api.annotation_tasks.get_clip_annotation(
            session, annotation_task
        )

    @annotation_tasks_router.post(
        "/detail/badges/",
        response_model=schemas.AnnotationTask,
    )
    async def add_annotation_status_badge(
        session: Session,
        annotation_task_uuid: UUID,
        state: AnnotationState,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        """Add a badge to an annotation task."""
        annotation_task = await api.annotation_tasks.get(
            session,
            annotation_task_uuid,
        )
        updated = await api.annotation_tasks.add_status_badge(
            session,
            annotation_task,
            state,
            user,
        )
        await session.commit()
        return updated

    @annotation_tasks_router.delete(
        "/detail/badges/",
        response_model=schemas.AnnotationTask,
    )
    async def remove_annotation_status_badge(
        session: Session,
        annotation_task_uuid: UUID,
        state: AnnotationState,
    ):
        """Remove a badge from an annotation task."""
        annotation_task = await api.annotation_tasks.get(
            session,
            annotation_task_uuid,
        )
        updated = await api.annotation_tasks.remove_status_badge(
            session,
            annotation_task,
            state,
        )
        await session.commit()
        return updated

    @annotation_tasks_router.get("/progress/", response_model=Progress)
    async def project_progress(
        session: Session,
        annotation_project_uuid: UUID,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        """RIMBA: answered clips per annotator in a project.

        Test accounts are left out (only a test account sees its own numbers).
        """
        T, B, U = (
            models.AnnotationTask,
            models.AnnotationStatusBadge,
            models.User,
        )
        CT, Tag = models.ClipAnnotationTag, models.Tag
        project = await api.annotation_projects.get(
            session, annotation_project_uuid
        )
        total = await session.scalar(
            select(func.count(T.id)).where(
                T.annotation_project_id == project.id
            )
        )
        tests = await test_ids(session)
        done = (
            await session.execute(
                select(
                    B.annotation_task_id,
                    U.username,
                    B.created_on,
                    U.name,
                    B.user_id,
                )
                .join(T, T.id == B.annotation_task_id)
                .join(U, U.id == B.user_id)
                .where(
                    T.annotation_project_id == project.id,
                    B.state == AnnotationState.completed,
                )
            )
        ).all()
        done = [r for r in done if r[4] not in tests or r[4] == user.id]
        today = (datetime.datetime.now(datetime.timezone.utc) + WIB).date()
        days = [
            today - datetime.timedelta(days=DAYS - 1 - i) for i in range(DAYS)
        ]
        index = {d: i for i, d in enumerate(days)}
        by_user, by_day, my_by_day, names = {}, [0] * DAYS, [0] * DAYS, {}
        by_slot = [[0] * SLOTS for _ in range(DAYS)]
        my_by_slot = [[0] * SLOTS for _ in range(DAYS)]
        # every active annotator is listed, also before their first answer (0)
        for name, display in (
            await session.execute(
                select(U.username, U.name).where(
                    U.is_active.is_(True),
                    U.is_superuser.is_(False),
                    (U.is_test.is_(False)) | (U.id == user.id),
                )
            )
        ).all():
            by_user[name], names[name] = 0, display or name
        for _, name, created_on, display, user_id in done:
            by_user[name] = by_user.get(name, 0) + 1
            names[name] = display or name
            local = _naive_utc(created_on) + WIB
            i = index.get(local.date())
            if i is not None:
                by_day[i] += user_id not in tests
                my_by_day[i] += name == user.username
                j = local.hour * SLOTS // 24
                by_slot[i][j] += user_id not in tests
                my_by_slot[i][j] += name == user.username
        answer_rows = (
            await session.execute(
                select(Tag.value, U.username, U.id)
                .join(CT, CT.tag_id == Tag.id)
                .join(U, U.id == CT.created_by_id)
                .join(T, T.clip_annotation_id == CT.clip_annotation_id)
                .where(
                    T.annotation_project_id == project.id,
                    Tag.key == ANSWER_KEY,
                )
            )
        ).all()
        answers = {v: 0 for v in ANSWER_VALUES}
        my_answers = {v: 0 for v in ANSWER_VALUES}
        for value, name, user_id in answer_rows:
            if user_id not in tests:
                answers[value] = answers.get(value, 0) + 1
            if name == user.username:
                my_answers[value] = my_answers.get(value, 0) + 1
        return Progress(
            done_by_me=by_user.get(user.username, 0),
            remaining=total - len({r[0] for r in done if r[4] not in tests}),
            total=total,
            by_user=by_user,
            today_by_me=my_by_day[-1],
            today_total=by_day[-1],
            by_day=by_day,
            my_by_day=my_by_day,
            days=[d.isoformat() for d in days],
            by_slot=by_slot,
            my_by_slot=my_by_slot,
            answers=answers,
            my_answers=my_answers,
            names=names,
        )

    @annotation_tasks_router.get("/mine/", response_model=list[MyAnswer])
    async def my_answers(
        session: Session,
        annotation_project_uuid: UUID,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        """RIMBA: the clips this annotator answered in a project, newest first.

        Lets annotators look back at their own results and reopen a clip to
        correct it (answer_task accepts a new answer from whoever answered it).
        """
        T, B = models.AnnotationTask, models.AnnotationStatusBadge
        CT, Tag, CN = (
            models.ClipAnnotationTag,
            models.Tag,
            models.ClipAnnotationNote,
        )
        SE, SET = models.SoundEventAnnotation, models.SoundEventAnnotationTag
        project = await api.annotation_projects.get(
            session, annotation_project_uuid
        )
        rows = (
            await session.execute(
                select(T.uuid, T.clip_annotation_id, B.created_on)
                .join(B, B.annotation_task_id == T.id)
                .where(
                    T.annotation_project_id == project.id,
                    B.user_id == user.id,
                    B.state == AnnotationState.completed,
                )
            )
        ).all()
        ca_ids = [ca for _, ca, _ in rows]
        if not ca_ids:
            return []
        mine: dict[int, dict[str, str]] = {}
        latest: dict[int, datetime.datetime] = {}
        for ca, key, value, created_on in (
            await session.execute(
                select(
                    CT.clip_annotation_id, Tag.key, Tag.value, CT.created_on
                )
                .join(Tag, Tag.id == CT.tag_id)
                .where(
                    CT.clip_annotation_id.in_(ca_ids),
                    CT.created_by_id == user.id,
                    Tag.key.in_((ANSWER_KEY, REASON_KEY, TRUE_SPECIES_KEY)),
                )
            )
        ).all():
            mine.setdefault(ca, {})[key] = value
            if ca not in latest or created_on > latest[ca]:
                latest[ca] = created_on
        labels: dict[int, list[str]] = {}
        for ca, value in (
            await session.execute(
                select(SE.clip_annotation_id, Tag.value)
                .join(SET, SET.sound_event_annotation_id == SE.id)
                .join(Tag, Tag.id == SET.tag_id)
                .where(
                    SE.clip_annotation_id.in_(ca_ids), Tag.key == SPECIES_KEY
                )
            )
        ).all():
            if value not in labels.setdefault(ca, []):
                labels[ca].append(value)
        notes = dict(
            (
                await session.execute(
                    select(CN.clip_annotation_id, func.count(CN.note_id))
                    .where(CN.clip_annotation_id.in_(ca_ids))
                    .group_by(CN.clip_annotation_id)
                )
            ).all()
        )
        out = [
            MyAnswer(
                task_uuid=uuid,
                answered_on=latest.get(ca, done_on),
                label=labels.get(ca, []),
                answer=mine.get(ca, {}).get(ANSWER_KEY),
                reason=mine.get(ca, {}).get(REASON_KEY),
                true_species=mine.get(ca, {}).get(TRUE_SPECIES_KEY),
                notes=notes.get(ca, 0),
            )
            for uuid, ca, done_on in rows
        ]
        out.sort(key=lambda a: _naive_utc(a.answered_on), reverse=True)
        return out

    @annotation_tasks_router.get("/report/")
    async def project_report(
        session: Session,
        annotation_project_uuid: UUID,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ) -> dict:
        """RIMBA: admin report of a project (strata, answers, notes, annotators)."""
        if not user.is_superuser:
            raise HTTPException(403, "Hanya admin.")
        project = await api.annotation_projects.get(
            session, annotation_project_uuid
        )
        rows, notes = await report.task_rows(session, project.id)
        out = report.build_report(rows, notes)
        out["accounts"] = await report.accounts(session)
        return out

    @annotation_tasks_router.get("/report/csv/")
    async def project_report_csv(
        session: Session,
        annotation_project_uuid: UUID,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        """RIMBA: one row per task with the blind strata and the answer (admin)."""
        if not user.is_superuser:
            raise HTTPException(403, "Hanya admin.")
        project = await api.annotation_projects.get(
            session, annotation_project_uuid
        )
        rows, _ = await report.task_rows(session, project.id)
        stamp = datetime.datetime.now(datetime.timezone.utc).strftime(
            "%Y%m%d_%H%M"
        )
        return Response(
            content="\ufeff" + report.rows_csv(rows),
            media_type="text/csv; charset=utf-8",
            headers={
                "Content-Disposition": f'attachment; filename="rimba_laporan_{project.uuid}_{stamp}.csv"'
            },
        )

    @annotation_tasks_router.get("/recent/", response_model=Recent)
    async def recent_values(
        session: Session,
        annotation_project_uuid: UUID,
        key: str,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        """RIMBA: values given before for an answer field, for autocomplete.

        key is REASON_KEY or TRUE_SPECIES_KEY. mine = this annotator's values in
        the project, most recently used first; team = values the other annotators
        (not test accounts) used and this one has not, most used first. The fixed choices
        (REASON_VALUES, NOT_SPECIES_VALUES) are left out: they have buttons.
        """
        if key not in (REASON_KEY, TRUE_SPECIES_KEY):
            raise HTTPException(
                422, f"key must be {REASON_KEY} or {TRUE_SPECIES_KEY}"
            )
        fixed = set(REASON_VALUES if key == REASON_KEY else NOT_SPECIES_VALUES)
        T, CT, Tag = (
            models.AnnotationTask,
            models.ClipAnnotationTag,
            models.Tag,
        )
        project = await api.annotation_projects.get(
            session, annotation_project_uuid
        )
        rows = (
            await session.execute(
                select(Tag.value, CT.created_by_id)
                .join(CT, CT.tag_id == Tag.id)
                .join(T, T.clip_annotation_id == CT.clip_annotation_id)
                .where(T.annotation_project_id == project.id, Tag.key == key)
                .order_by(CT.created_on.desc(), CT.id.desc())
            )
        ).all()
        tests = await test_ids(session)
        mine: list[str] = []
        team: dict[str, int] = {}
        for value, by in rows:
            if value in fixed or (by in tests and by != user.id):
                continue
            if by == user.id:
                if value not in mine:
                    mine.append(value)
            else:
                team[value] = team.get(value, 0) + 1
        others = sorted(
            (v for v in team if v not in mine), key=lambda v: -team[v]
        )
        return Recent(mine=mine[:20], team=others[:50])

    @annotation_tasks_router.post(
        "/answer/", response_model=schemas.AnnotationTask
    )
    async def answer_task(
        session: Session,
        annotation_task_uuid: UUID,
        value: str,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
        reason: str | None = None,
        true_species: str | None = None,
        listen_band: str | None = None,
        listen_time: str | None = None,
    ):
        """RIMBA: store the annotator's answer and mark the clip done.

        "tidak yakin" needs a reason: one of REASON_VALUES or free text. "tidak"
        needs what was heard instead: a species name (any text, so a species
        outside the project list can be typed) or one of NOT_SPECIES_VALUES.
        Free text is whitespace-collapsed and at most FREE_TEXT_MAX characters.
        Only the annotator who holds the clip (latest "assigned" badge, lease not
        taken over) or who already answered it may answer; otherwise 409, so a
        clip that went back to the queue cannot be answered twice.
        listen_band ("<low>-<high>", Hz) and listen_time ("<start>-<end>", s) are
        the box of the last filtered "Dengar pilihan" playback, stored together as
        FILTER_KEY; without them the stored box stays.
        """
        if value not in ANSWER_VALUES:
            raise HTTPException(422, f"value must be one of {ANSWER_VALUES}")
        reason = _clean(reason) if value == "tidak yakin" else None
        true_species = _clean(true_species) if value == "tidak" else None
        if value == "tidak yakin" and reason is None:
            raise HTTPException(422, "reason is required for 'tidak yakin'")
        if value == "tidak" and true_species is None:
            raise HTTPException(422, "true_species is required for 'tidak'")
        for text in (reason, true_species):
            if text is not None and len(text) > FREE_TEXT_MAX:
                raise HTTPException(
                    422, f"text longer than {FREE_TEXT_MAX} characters"
                )
        band = None
        if listen_band is not None:
            m = LISTEN_BAND.match(listen_band.strip())
            if m is None or int(m[1]) >= int(m[2]):
                raise HTTPException(
                    422, "listen_band must be '<low>-<high>' in Hz, low < high"
                )
            band = f"{int(m[1])}-{int(m[2])} Hz"
        if listen_time is not None:
            m = LISTEN_TIME.match(listen_time.strip())
            if band is None or m is None or float(m[1]) >= float(m[2]):
                raise HTTPException(
                    422,
                    "listen_time must be '<start>-<end>' in s, start < end, with listen_band",
                )
            band += f"; {float(m[1]):.2f}-{float(m[2]):.2f} s"
        B = models.AnnotationStatusBadge
        async with CLAIM_LOCK:
            api.annotation_tasks._cache.clear()
            task = await api.annotation_tasks.get(
                session, annotation_task_uuid
            )
            rows = (
                await session.execute(
                    select(B.user_id, B.state, B.created_on).where(
                        B.annotation_task_id == task.id
                    )
                )
            ).all()
            # a real annotator does not see test accounts on the clip (their
            # traces were removed when the clip was taken)
            tests = await test_ids(session)
            if user.id not in tests:
                rows = [r for r in rows if r[0] not in tests]
            done_by = {
                u for u, st, _ in rows if st == AnnotationState.completed
            }
            held = [
                (c, u) for u, st, c in rows if st == AnnotationState.assigned
            ]
            holder = max(held, key=lambda x: x[0])[1] if held else None
            if user.id not in done_by and (done_by or holder != user.id):
                raise HTTPException(
                    409, "Klip ini sudah dialihkan ke anotator lain."
                )
            clip_annotation = await api.annotation_tasks.get_clip_annotation(
                session, task
            )
            wanted = {
                ANSWER_KEY: value,
                REASON_KEY: reason,
                TRUE_SPECIES_KEY: true_species,
            }
            if band is not None:
                wanted[FILTER_KEY] = band
            for old in list(clip_annotation.tags):
                if old.key in wanted and old.value != wanted[old.key]:
                    clip_annotation = await api.clip_annotations.remove_tag(
                        session, clip_annotation, old
                    )
            for key, val in wanted.items():
                if val is not None and not any(
                    t.key == key and t.value == val
                    for t in clip_annotation.tags
                ):
                    tag = await api.tags.get_or_create(
                        session, key=key, value=val
                    )
                    clip_annotation = await api.clip_annotations.add_tag(
                        session, clip_annotation, tag, user
                    )
            if user.id not in done_by:
                task = await api.annotation_tasks.add_status_badge(
                    session, task, AnnotationState.completed, user
                )
            await session.commit()
            return task

    @annotation_tasks_router.post("/claim/", response_model=Claim)
    async def claim_task(
        session: Session,
        annotation_project_uuid: UUID,
        user: Annotated[schemas.SimpleUser, Depends(active_user)],
    ):
        """RIMBA: give the annotator a clip to answer.

        The clip the annotator already holds (taken, not answered) comes first;
        otherwise the first clip in task order that is not answered and not held
        by someone else within the lease. Taking a clip adds an "assigned" badge.

        Test accounts: a real annotator does not see them (their badges do not
        count, and taking such a clip removes what they left there, see
        purge_test). A test account takes clips from the end of the queue, so it
        rarely meets the annotators, and never a clip they hold or answered.
        remaining counts only real answers.
        """
        T, B = models.AnnotationTask, models.AnnotationStatusBadge
        async with CLAIM_LOCK:
            project = await api.annotation_projects.get(
                session, annotation_project_uuid
            )
            ids = (
                await session.scalars(
                    select(T.id)
                    .where(T.annotation_project_id == project.id)
                    .order_by(T.id)
                )
            ).all()
            in_project = select(T.id).where(
                T.annotation_project_id == project.id
            )
            rows = (
                await session.execute(
                    select(
                        B.annotation_task_id, B.user_id, B.state, B.created_on
                    ).where(B.annotation_task_id.in_(in_project))
                )
            ).all()
            # repeats for inter-annotator agreement: GAP places after their
            # original, and never to whoever answered or holds the other task
            pairs = await replicate_pairs(session, project.id)
            ids = queue_order(list(ids), pairs)
            twin = {**pairs, **{o: r for r, o in pairs.items()}}
            tests = await test_ids(session)
            is_test = user.id in tests
            if is_test:
                ids = ids[::-1]
            else:
                rows = [r for r in rows if r[1] not in tests]
            completed, real_done, mine_done, holder = set(), set(), 0, {}
            mine: set[int] = set()
            for task_id, user_id, state, created_on in rows:
                if state == AnnotationState.completed:
                    completed.add(task_id)
                    if user_id not in tests:
                        real_done.add(task_id)
                    mine_done += user_id == user.id
                    if user_id == user.id:
                        mine.add(task_id)
                elif state == AnnotationState.assigned:
                    if (
                        task_id not in holder
                        or created_on > holder[task_id][1]
                    ):
                        holder[task_id] = (user_id, created_on)
            open_ids = [i for i in ids if i not in completed]
            now = datetime.datetime.now(datetime.timezone.utc).replace(
                tzinfo=None
            )
            pick = next(
                (
                    i
                    for i in open_ids
                    if i in holder and holder[i][0] == user.id
                ),
                None,
            )
            if pick is None:
                mine |= {
                    i
                    for i, (u, at) in holder.items()
                    if u == user.id and _naive_utc(at) >= now - LEASE
                }
                pick = next(
                    (
                        i
                        for i in open_ids
                        if (
                            i not in holder
                            or _naive_utc(holder[i][1]) < now - LEASE
                        )
                        and twin.get(i) not in mine
                    ),
                    None,
                )
            task = None
            if pick is not None:
                if not is_test:
                    await purge_test(session, pick, tests)
                # (re)start my lease: one assigned badge per user and task
                await session.execute(
                    delete(B).where(
                        B.annotation_task_id == pick,
                        B.user_id == user.id,
                        B.state == AnnotationState.assigned,
                    )
                )
                session.add(
                    B(
                        state=AnnotationState.assigned,
                        annotation_task_id=pick,
                        user_id=user.id,
                    )
                )
                await session.commit()
                api.annotation_tasks._cache.clear()
                uuid = await session.scalar(select(T.uuid).where(T.id == pick))
                task = await api.annotation_tasks.get(session, uuid)
            return Claim(
                task=task,
                done_by_me=mine_done,
                remaining=len(ids) - len(real_done),
                total=len(ids),
            )

    return annotation_tasks_router
