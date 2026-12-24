"""Make a small, fully invented RIMBA database for the verify skill.

RIMBA_DATA_DIR, RIMBA_DB_NAME and RIMBA_AUDIO_DIR must point into a temporary folder
(run.sh sets them). Prints the project uuid. Names and texts are long on purpose:
short ones hide overflow.
"""

import asyncio
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from soundevent import data

from rimba import api, schemas
from rimba.system.database import get_database_url, init_database
from rimba.system.settings import get_settings

TMP = Path(os.environ["RIMBA_DATA_DIR"]).resolve()
SPECIES = [
    "Great Argus",
    "Rufous-crowned Babbler",
    "Black-and-yellow Broadbill",
    "Moustached Babbler",
]
CLIPS = 16
SR = 24000


def song(path: Path, k: int) -> None:
    t = np.arange(SR * 6) / SR
    rng = np.random.default_rng(k)
    x = 0.02 * rng.standard_normal(t.size)
    on = (t > 2) & (t < 4)
    x[on] += 0.3 * np.sin(2 * np.pi * (1500 + 100 * k) * t[on])
    sf.write(path, x, SR)


async def main() -> None:
    s = get_settings()
    audio = Path(s.audio_dir).resolve()
    db = Path(s.db_name).resolve()
    if not (db.is_relative_to(TMP) and audio.is_relative_to(TMP)):
        sys.exit("refusing: database or audio outside the temporary folder")
    if db.exists():
        sys.exit(f"refusing: {db} already exists")
    audio.mkdir(parents=True, exist_ok=True)
    await init_database(s)
    async with api.create_session(get_database_url(s)) as ses:
        pw = os.environ["VERIFY_PASSWORD"]
        await api.users.create(
            ses, username="admin", password=pw, email="admin@example.org",
            name="Admin Uji", is_superuser=True,
        )
        # one annotator per language: both walk through the pages at the same time
        annotators = [
            await api.users.create(
                ses, username=f"anotator-{lang}", password=pw,
                email=f"anotator-{lang}@example.org", name=name,
            )
            for lang, name in (
                ("id", "Bartholomeus Kusumawardhana Situmorang"),
                ("en", "Maximiliana Featherstonehaugh-Cholmondeley"),
            )
        ]
        proj = await api.annotation_projects.create(
            ses,
            name="Uji tampilan suara burung === EN === Bird sound display test",
            description="Klip karangan untuk uji tampilan. === EN === Invented clips for display tests.",
            annotation_instructions="Dengarkan suara di dalam kotak.\nLalu jawab.\n=== EN ===\nListen to the sound in the box.\nThen answer.",
        )
        tags = [
            await api.tags.get_or_create(ses, key="species", value=v)
            for v in SPECIES
        ]
        for tag in tags:
            proj = await api.annotation_projects.add_tag(ses, proj, tag)
        answers = [
            [("jawaban", "ya")],
            [("jawaban", "tidak"), ("spesies_benar", "Rufous-crowned Babbler")],
            [("jawaban", "tidak yakin"), ("alasan", "hujan deras dan banyak serangga")],
            [("jawaban", "ya")],
        ]
        for k in range(CLIPS):
            who = annotators[k // len(answers) % 2]
            path = audio / f"uji_{k:02d}.wav"
            song(path, k)
            rec = await api.recordings.create(ses, path=path, audio_dir=audio)
            clip = await api.clips.create(ses, recording=rec, start_time=0, end_time=6)
            for name, value in {
                "rimba_metode": k % 2,
                "rimba_skor": 0.15 + 0.05 * k,
                "rimba_sumber": 1 + k % 2,
            }.items():
                await api.features.get_or_create(ses, name=name)
                clip = await api.clips.add_feature(
                    ses, clip, schemas.Feature(name=name, value=float(value))
                )
            ca = await api.clip_annotations.create(ses, clip=clip)
            se = await api.sound_events.create(
                ses,
                recording=rec,
                geometry=data.BoundingBox(coordinates=[2, 1000, 4, 3500]),
            )
            sea = await api.sound_event_annotations.create(
                ses, sound_event=se, clip_annotation=ca, created_by=who
            )
            await api.sound_event_annotations.add_tag(ses, sea, tags[k % len(tags)])
            task = await api.annotation_tasks.create(
                ses, annotation_project=proj, clip=clip, clip_annotation_id=ca.id
            )
            if k < 2 * len(answers):
                for key, value in answers[k % len(answers)]:
                    tag = await api.tags.get_or_create(ses, key=key, value=value)
                    ca = await api.clip_annotations.add_tag(ses, ca, tag, user=who)
                await api.annotation_tasks.add_status_badge(
                    ses, task, data.AnnotationState.completed, user=who
                )
        await ses.commit()
        print(proj.uuid)


asyncio.run(main())
