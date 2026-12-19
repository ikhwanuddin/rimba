"""RIMBA: admin report of a validation project (stage 2, Tseng et al. 2025 design).

One row per annotation task: the claimed species (the "species" tag on the box),
where the clip comes from (blind clip features, see rimba.system.app.blind:
rimba_metode 0 mono / 1 beam, rimba_skor BirdNET score, rimba_sumber 1 season
sample / 2 unboxed beam claim), and the answer (clip tags jawaban, alasan,
spesies_benar), who gave it and when. Notes on the clip are the annotators'
comments and bug reports. Tasks without the blind features (test projects) get
metode "?" and no score class.
"""

import csv
import datetime
import io
import math
import re
import statistics
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass

from soundevent.data import AnnotationState
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rimba import models
from rimba.replicates import REPLICATE_FEATURE

OTHER_SCORE_FEATURE = "rimba_skor_lain"
POOL_FEATURE = "rimba_kolam"

ANSWER_KEY, REASON_KEY, TRUE_SPECIES_KEY, SPECIES_KEY = (
    "jawaban",
    "alasan",
    "spesies_benar",
    "species",
)
FILTER_KEY = "filter_dengar"  # last "Dengar pilihan" box, e.g. "1200-3400 Hz; 1.50-4.20 s"
# the box as numbers for the CSV (older answers have the band only)
FILTER_BOX = re.compile(r"^(\d+)-(\d+) Hz(?:; ([\d.]+)-([\d.]+) s)?$")
ANSWERS = ("ya", "tidak", "tidak yakin")
NOT_SPECIES = ("tidak tahu", "bukan burung", "tidak ada suara")
METHODS = {0: "mono", 1: "beam"}
SOURCES = {1: "2a", 2: "2b"}
CLASS_WIDTH = 0.05
CLASSES = [
    round(0.10 + CLASS_WIDTH * i, 2) for i in range(18)
]  # 0.10 ... 0.95
PER_CLASS = 10  # Tseng et al. 2025: 10 clips per score class
UNSURE_LIMIT = (
    0.15  # Petry et al. 2026: drop a species with more than 15% unsure
)
WIB = datetime.timedelta(hours=7)
LEASE_SECONDS = 30 * 60


def score_class(score: float | None) -> float | None:
    """Lower edge of the 0.05 score class (0.10 ... 0.95), None outside."""
    if score is None or math.isnan(score):
        return None
    k = round(math.floor(round(score / CLASS_WIDTH, 6)) * CLASS_WIDTH, 2)
    k = min(k, CLASSES[-1])
    return k if k >= CLASSES[0] else None


def _utc(t: datetime.datetime | None) -> datetime.datetime | None:
    if t is None:
        return None
    return t if t.tzinfo else t.replace(tzinfo=datetime.timezone.utc)


@dataclass
class Row:
    task_uuid: str
    clip_uuid: str
    recording: str
    species: str
    metode: str
    skor: float | None
    kelas: float | None
    sumber: str
    jawaban: str | None = None
    alasan: str | None = None
    spesies_benar: str | None = None
    filter_dengar: str | None = None
    filter_low_hz: int | None = None
    filter_high_hz: int | None = None
    filter_start_s: float | None = None
    filter_end_s: float | None = None
    catatan: str = ""
    annotator: str | None = None
    waktu: str | None = None
    detik: float | None = None
    # BirdNET score of the other method in the same 3 s window (0 = no claim)
    skor_lain: float | None = None
    # claims in this clip's stratum (species x method x class) in its pool
    kolam: int | None = None
    # repeat for inter-annotator agreement: task uuid of the original
    ulangan_dari: str | None = None


async def task_rows(
    session: AsyncSession, project_id: int
) -> tuple[list[Row], list[dict]]:
    """All tasks of a project as Rows, plus all notes (newest first).

    Test accounts (models.User.is_test) are left out: their answers, badges and
    notes are not part of the ground truth.
    """
    T, C, R = models.AnnotationTask, models.Clip, models.Recording
    CF, FN = models.ClipFeature, models.FeatureName
    SEA, SEAT, Tag = (
        models.SoundEventAnnotation,
        models.SoundEventAnnotationTag,
        models.Tag,
    )
    CT, B, U = (
        models.ClipAnnotationTag,
        models.AnnotationStatusBadge,
        models.User,
    )
    CAN, N = models.ClipAnnotationNote, models.Note
    real = U.is_test.is_(False)
    test_users = select(U.id).where(U.is_test.is_(True))

    tasks = (
        await session.execute(
            select(T.id, T.uuid, T.clip_annotation_id, C.id, C.uuid, R.path)
            .join(C, C.id == T.clip_id)
            .join(R, R.id == C.recording_id)
            .where(T.annotation_project_id == project_id)
            .order_by(T.id)
        )
    ).all()
    in_project = select(T.id).where(T.annotation_project_id == project_id)
    clips_in = select(T.clip_id).where(T.annotation_project_id == project_id)
    ca_in = select(T.clip_annotation_id).where(
        T.annotation_project_id == project_id
    )

    feats: dict[int, dict[str, float]] = defaultdict(dict)
    for clip_id, name, value in (
        await session.execute(
            select(CF.clip_id, FN.name, CF.value)
            .join(FN, FN.id == CF.feature_name_id)
            .where(
                CF.clip_id.in_(clips_in),
                FN.name.like("rimba\\_%", escape="\\"),
            )
        )
    ).all():
        feats[clip_id][name] = value

    species: dict[int, str] = {}
    for ca_id, value in (
        await session.execute(
            select(SEA.clip_annotation_id, Tag.value)
            .join(SEAT, SEAT.sound_event_annotation_id == SEA.id)
            .join(Tag, Tag.id == SEAT.tag_id)
            .where(SEA.clip_annotation_id.in_(ca_in), Tag.key == SPECIES_KEY)
            .order_by(SEA.id)
        )
    ).all():
        species.setdefault(ca_id, value)

    answer: dict[int, dict[str, str]] = defaultdict(dict)
    for ca_id, key, value in (
        await session.execute(
            select(CT.clip_annotation_id, Tag.key, Tag.value)
            .join(Tag, Tag.id == CT.tag_id)
            .where(
                CT.clip_annotation_id.in_(ca_in),
                CT.created_by_id.not_in(test_users)
                | CT.created_by_id.is_(None),
                Tag.key.in_(
                    (ANSWER_KEY, REASON_KEY, TRUE_SPECIES_KEY, FILTER_KEY)
                ),
            )
        )
    ).all():
        answer[ca_id][key] = value

    done: dict[int, tuple[str, datetime.datetime, object]] = {}
    assigned: dict[tuple[int, object], list[datetime.datetime]] = defaultdict(
        list
    )
    for task_id, user_id, name, state, created_on in (
        await session.execute(
            select(
                B.annotation_task_id,
                B.user_id,
                U.username,
                B.state,
                B.created_on,
            )
            .join(U, U.id == B.user_id)
            .where(B.annotation_task_id.in_(in_project), real)
        )
    ).all():
        created_on = _utc(created_on)
        if state == AnnotationState.completed:
            if task_id not in done or created_on < done[task_id][1]:
                done[task_id] = (name, created_on, user_id)
        elif state == AnnotationState.assigned:
            assigned[(task_id, user_id)].append(created_on)

    task_of_ca = {t[2]: t[1] for t in tasks}
    notes_by_ca: dict[int, list[str]] = defaultdict(list)
    notes = []
    for ca_id, message, name, created_on, is_issue in (
        await session.execute(
            select(
                CAN.clip_annotation_id,
                N.message,
                U.username,
                N.created_on,
                N.is_issue,
            )
            .join(N, N.id == CAN.note_id)
            .join(U, U.id == N.created_by_id)
            .where(CAN.clip_annotation_id.in_(ca_in), real)
            .order_by(N.created_on.desc())
        )
    ).all():
        notes_by_ca[ca_id].append(message)
        notes.append(
            dict(
                task_uuid=str(task_of_ca[ca_id]),
                species=species.get(ca_id, "?"),
                annotator=name,
                waktu=_utc(created_on).isoformat(),
                message=message,
                is_issue=bool(is_issue),
            )
        )

    uuid_of_clip = {t[3]: str(t[1]) for t in tasks}
    rows = []
    for task_id, task_uuid, ca_id, clip_id, clip_uuid, path in tasks:
        f = feats.get(clip_id, {})
        metode = (
            METHODS.get(int(f["rimba_metode"]), "?")
            if "rimba_metode" in f
            else "?"
        )
        skor = f.get("rimba_skor")
        sumber = (
            SOURCES.get(int(f["rimba_sumber"]), "?")
            if "rimba_sumber" in f
            else "?"
        )
        a = answer.get(ca_id, {})
        row = Row(
            task_uuid=str(task_uuid),
            clip_uuid=str(clip_uuid),
            recording=str(path).split("/")[-1],
            species=species.get(ca_id, "?"),
            metode=metode,
            skor=round(skor, 4) if skor is not None else None,
            kelas=score_class(skor),
            sumber=sumber,
            jawaban=a.get(ANSWER_KEY),
            alasan=a.get(REASON_KEY),
            spesies_benar=a.get(TRUE_SPECIES_KEY),
            filter_dengar=a.get(FILTER_KEY),
            catatan=" | ".join(notes_by_ca.get(ca_id, [])),
            skor_lain=f.get(OTHER_SCORE_FEATURE),
            kolam=int(f[POOL_FEATURE]) if POOL_FEATURE in f else None,
            ulangan_dari=uuid_of_clip.get(int(f[REPLICATE_FEATURE]))
            if REPLICATE_FEATURE in f
            else None,
        )
        box = FILTER_BOX.match(row.filter_dengar or "")
        if box:
            row.filter_low_hz, row.filter_high_hz = int(box[1]), int(box[2])
            if box[3] is not None:
                row.filter_start_s, row.filter_end_s = (
                    float(box[3]),
                    float(box[4]),
                )
        if task_id in done:
            name, at, user_id = done[task_id]
            row.annotator, row.waktu = name, at.isoformat()
            starts = [
                s for s in assigned.get((task_id, user_id), []) if s <= at
            ]
            if starts:
                secs = (at - max(starts)).total_seconds()
                if 0 < secs <= LEASE_SECONDS:
                    row.detik = round(secs, 1)
        rows.append(row)
    return rows, notes


def _pct(a: int, b: int) -> float | None:
    return round(a / b, 4) if b else None


def build_report(rows: list[Row], notes: list[dict]) -> dict:
    """Summaries for the admin page (all numbers come from rows).

    Repeats (rows with ulangan_dari) are left out of every main number: the
    original's answer is the one used. They only feed "agreement" (pairs of
    original and repeat answers) and the annotators' workload.
    """
    repeats = [r for r in rows if r.ulangan_dari]
    rows = [r for r in rows if not r.ulangan_dari]
    answered = [r for r in rows if r.jawaban]
    by_uuid = {r.task_uuid: r for r in rows}
    pairs = []
    for rep in repeats:
        o = by_uuid.get(rep.ulangan_dari or "")
        if o is not None and o.jawaban and rep.jawaban:
            pairs.append(
                [
                    o.species,
                    o.metode,
                    o.kelas,
                    o.jawaban,
                    rep.jawaban,
                    o.annotator,
                    rep.annotator,
                ]
            )
    groups = sorted(
        {(r.species, r.metode) for r in rows}, key=lambda g: (g[0], g[1])
    )

    strata = []
    cells = defaultdict(lambda: [0, 0])
    for r in rows:
        if r.kelas is not None:
            c = cells[(r.species, r.metode, r.kelas)]
            c[0] += 1
            c[1] += bool(r.jawaban)
    for (sp, me, k), (total, done) in sorted(cells.items()):
        strata.append(
            dict(species=sp, metode=me, kelas=k, total=total, answered=done)
        )

    summary, heard = [], []
    for sp, me in groups:
        g = [r for r in rows if (r.species, r.metode) == (sp, me)]
        n = Counter(r.jawaban for r in g if r.jawaban)
        ya, tidak, unsure = n["ya"], n["tidak"], n["tidak yakin"]
        answered_g = ya + tidak + unsure
        summary.append(
            dict(
                species=sp,
                metode=me,
                total=len(g),
                answered=answered_g,
                ya=ya,
                tidak=tidak,
                tidak_yakin=unsure,
                unsure_pct=_pct(unsure, answered_g),
                unsure_flag=bool(
                    answered_g and unsure / answered_g > UNSURE_LIMIT
                ),
                precision=_pct(ya, ya + tidak),
                filtered=sum(1 for r in g if r.jawaban and r.filter_dengar),
                sumber=dict(Counter(r.sumber for r in g)),
            )
        )
        said = Counter(
            r.spesies_benar
            for r in g
            if r.jawaban == "tidak" and r.spesies_benar
        )
        other = Counter(
            {k: v for k, v in said.items() if k not in NOT_SPECIES}
        )
        heard.append(
            dict(
                species=sp,
                metode=me,
                tidak=tidak,
                fixed={k: said.get(k, 0) for k in NOT_SPECIES},
                other_total=sum(other.values()),
                other=other.most_common(8),
            )
        )

    reasons = [
        dict(
            task_uuid=r.task_uuid,
            species=r.species,
            metode=r.metode,
            annotator=r.annotator,
            waktu=r.waktu,
            alasan=r.alasan,
        )
        for r in sorted(answered, key=lambda r: r.waktu or "", reverse=True)
        if r.jawaban == "tidak yakin"
    ]
    reason_counts = Counter(
        r.alasan for r in answered if r.jawaban == "tidak yakin"
    )

    today = (datetime.datetime.now(datetime.timezone.utc) + WIB).date()
    annotators = []
    worked = answered + [r for r in repeats if r.jawaban]
    for name in sorted({r.annotator for r in worked if r.annotator}):
        mine = [r for r in worked if r.annotator == name]
        secs = [r.detik for r in mine if r.detik is not None]
        annotators.append(
            dict(
                annotator=name,
                answers=len(mine),
                today=sum(
                    1
                    for r in mine
                    if r.waktu
                    and (datetime.datetime.fromisoformat(r.waktu) + WIB).date()
                    == today
                ),
                unsure_pct=_pct(
                    sum(r.jawaban == "tidak yakin" for r in mine), len(mine)
                ),
                median_seconds=round(statistics.median(secs), 1)
                if secs
                else None,
                timed=len(secs),
                filtered=sum(1 for r in mine if r.filter_dengar),
            )
        )

    return dict(
        total=len(rows),
        answered=len(answered),
        classes=CLASSES,
        per_class=PER_CLASS,
        unsure_limit=UNSURE_LIMIT,
        has_strata=bool(strata),
        answers={a: sum(r.jawaban == a for r in answered) for a in ANSWERS},
        # answers given after a filtered "Dengar pilihan" playback, per answer value
        filtered={
            a: sum(r.jawaban == a and bool(r.filter_dengar) for r in answered)
            for a in ANSWERS
        },
        strata=strata,
        summary=summary,
        heard=heard,
        notes=notes,
        reasons=reasons,
        reason_counts=reason_counts.most_common(),
        annotators=annotators,
        # inter-annotator agreement: [species, method, score class, original
        # answer, repeat answer, original annotator, repeat annotator]
        repeats=dict(
            total=len(repeats),
            answered=sum(1 for r in repeats if r.jawaban),
        ),
        pairs=pairs,
        # size of each season-sample (2a) stratum's claim pool: [species,
        # method, class, claims]; with the class precision it gives the
        # season precision and N_TP (Tseng et al. 2025)
        pools=sorted(
            {
                (r.species, r.metode, r.kelas, r.kolam)
                for r in rows
                if r.sumber == "2a"
                and r.kolam is not None
                and r.kelas is not None
            }
        ),
        # one answered season-sample (2a) clip per item: species, method,
        # BirdNET score, score class, answer. The admin page draws precision
        # against score from these (Wood & Kahl 2024; Tseng et al. 2025);
        # 2b clips come from another pool (unboxed claims), so they are left out
        points=[
            [r.species, r.metode, r.skor, r.kelas, r.jawaban, r.skor_lain]
            for r in answered
            if r.sumber == "2a"
            and r.skor is not None
            and r.metode in ("mono", "beam")
        ],
    )


CSV_COLUMNS = list(Row.__dataclass_fields__)


async def accounts(session: AsyncSession) -> list[dict]:
    """Non-admin accounts with their last login and last access (ISO, UTC)."""
    users = (
        await session.execute(
            select(models.User)
            .where(
                models.User.is_superuser.is_(False),
                models.User.is_test.is_(False),
            )
            .order_by(models.User.username)
        )
    ).scalars()

    def iso(t):
        return _utc(t).isoformat() if t else None

    return [
        dict(
            username=u.username,
            name=u.name,
            active=u.is_active,
            last_login=iso(u.last_login_on),
            last_seen=iso(u.last_seen_on),
        )
        for u in users
    ]


def rows_csv(rows: list[Row]) -> str:
    buf = io.StringIO()
    w = csv.DictWriter(buf, fieldnames=CSV_COLUMNS)
    w.writeheader()
    for r in rows:
        w.writerow({k: ("" if v is None else v) for k, v in asdict(r).items()})
    return buf.getvalue()


__all__ = ["Row", "build_report", "rows_csv", "score_class", "task_rows"]
