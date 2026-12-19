"""RIMBA: repeated clips for inter-annotator agreement (GT stage 2, Rifqi 19 Dec 2026).

A share of the clips of a validation project is answered a second time, by another annotator, to measure agreement
(Cohen's kappa). The repeat is a task of its own in the same project: a copy of the clip (same recording, end time
1 microsecond shorter, because a project holds one task per clip) with its own clip annotation, so the second
annotator cannot see the first answer, reason, notes or "Dengar pilihan" box. The copy carries the blind clip
feature REPLICATE_FEATURE = database id of the original clip (blind like every "rimba_" feature).

The claim queue puts a repeat GAP places after its original and never gives either task of a pair to an annotator
who answered or holds the other one. The report keeps repeats out of every main number (the original's answer is
the one used) and pairs the two answers for the agreement section.
"""

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from rimba import models

REPLICATE_FEATURE = "rimba_ulang_dari"
GAP = 150


async def replicate_pairs(
    session: AsyncSession, project_id: int
) -> dict[int, int]:
    """Repeat task id -> original task id, for the repeats of a project."""
    T, CF, FN = models.AnnotationTask, models.ClipFeature, models.FeatureName
    task_of_clip = dict(
        (
            await session.execute(
                select(T.clip_id, T.id).where(
                    T.annotation_project_id == project_id
                )
            )
        ).all()
    )
    rows = (
        await session.execute(
            select(CF.clip_id, CF.value)
            .join(FN, FN.id == CF.feature_name_id)
            .where(
                FN.name == REPLICATE_FEATURE,
                CF.clip_id.in_(
                    select(T.clip_id).where(
                        T.annotation_project_id == project_id
                    )
                ),
            )
        )
    ).all()
    out = {}
    for clip_id, original_clip in rows:
        rep, orig = (
            task_of_clip.get(clip_id),
            task_of_clip.get(int(original_clip)),
        )
        if rep is not None and orig is not None:
            out[rep] = orig
    return out


def queue_order(ids: list[int], pairs: dict[int, int]) -> list[int]:
    """Task ids in claim order: originals in id order, each repeat GAP places after its original."""
    if not pairs:
        return ids
    base = [i for i in ids if i not in pairs]
    pos = {i: k for k, i in enumerate(base)}
    return sorted(
        ids,
        key=lambda i: (
            (pos[pairs[i]] + GAP + 0.5)
            if i in pairs and pairs[i] in pos
            else pos.get(i, len(base) + GAP)
        ),
    )
