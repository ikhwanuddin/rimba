import { AxiosInstance } from "axios";
import { z } from "zod";

import { GetMany, Page } from "@/lib/api/common";
import * as schemas from "@/lib/schemas";
import type * as types from "@/lib/types";

const DEFAULT_ENDPOINTS = {
  createMany: "/api/v1/annotation_tasks/",
  getMany: "/api/v1/annotation_tasks/",
  get: "/api/v1/annotation_tasks/detail/",
  getAnnotations: "/api/v1/annotation_tasks/detail/clip_annotation/",
  delete: "/api/v1/annotation_tasks/detail/",
  addBadge: "/api/v1/annotation_tasks/detail/badges/",
  removeBadge: "/api/v1/annotation_tasks/detail/badges/",
  claim: "/api/v1/annotation_tasks/claim/",
  answer: "/api/v1/annotation_tasks/answer/",
  progress: "/api/v1/annotation_tasks/progress/",
  recent: "/api/v1/annotation_tasks/recent/",
  mine: "/api/v1/annotation_tasks/mine/",
  report: "/api/v1/annotation_tasks/report/",
  reportCsv: "/api/v1/annotation_tasks/report/csv/",
};

export const ProgressSchema = z.object({
  done_by_me: z.number(),
  remaining: z.number(),
  total: z.number(),
  by_user: z.record(z.number()),
  today_by_me: z.number(),
  today_total: z.number(),
  by_day: z.array(z.number()),
  my_by_day: z.array(z.number()),
  days: z.array(z.string()),
  by_slot: z.array(z.array(z.number())).default([]),
  my_by_slot: z.array(z.array(z.number())).default([]),
  answers: z.record(z.number()),
  my_answers: z.record(z.number()),
  names: z.record(z.string()).default({}),
});
export type Progress = z.infer<typeof ProgressSchema>;

/* RIMBA: one clip the annotator answered (their own results), newest first. */
export const MyAnswerSchema = z.object({
  task_uuid: z.string(),
  answered_on: z.coerce.date(),
  label: z.array(z.string()),
  answer: z.string().nullable(),
  reason: z.string().nullable(),
  true_species: z.string().nullable(),
  notes: z.number(),
});
export type MyAnswer = z.infer<typeof MyAnswerSchema>;

/* RIMBA: values given before for an answer field (autocomplete), newest first. */
export const RecentSchema = z.object({
  mine: z.array(z.string()),
  team: z.array(z.string()),
});
export type Recent = z.infer<typeof RecentSchema>;

/* RIMBA: admin report of a project (see back/src/rimba/report.py). */
const pct = z.number().nullable();
export const ReportSchema = z.object({
  total: z.number(),
  answered: z.number(),
  classes: z.array(z.number()),
  per_class: z.number(),
  unsure_limit: z.number(),
  has_strata: z.boolean(),
  answers: z.record(z.number()),
  // answers given after a filtered "Dengar pilihan" playback (older servers: none)
  filtered: z.record(z.number()).default({}),
  strata: z.array(
    z.object({
      species: z.string(),
      metode: z.string(),
      kelas: z.number(),
      total: z.number(),
      answered: z.number(),
    }),
  ),
  summary: z.array(
    z.object({
      species: z.string(),
      metode: z.string(),
      total: z.number(),
      answered: z.number(),
      ya: z.number(),
      tidak: z.number(),
      tidak_yakin: z.number(),
      unsure_pct: pct,
      unsure_flag: z.boolean(),
      precision: pct,
      filtered: z.number().default(0),
      sumber: z.record(z.number()),
    }),
  ),
  heard: z.array(
    z.object({
      species: z.string(),
      metode: z.string(),
      tidak: z.number(),
      fixed: z.record(z.number()),
      other_total: z.number(),
      other: z.array(z.tuple([z.string(), z.number()])),
    }),
  ),
  notes: z.array(
    z.object({
      task_uuid: z.string(),
      species: z.string(),
      annotator: z.string(),
      waktu: z.string(),
      message: z.string(),
      is_issue: z.boolean(),
    }),
  ),
  reasons: z.array(
    z.object({
      task_uuid: z.string(),
      species: z.string(),
      metode: z.string(),
      annotator: z.string().nullable(),
      waktu: z.string().nullable(),
      alasan: z.string().nullable(),
    }),
  ),
  reason_counts: z.array(z.tuple([z.string().nullable(), z.number()])),
  // answered season-sample (2a) clips: species, method, score, class, answer,
  // other method's score in the same window (0 = no claim; null = not imported)
  points: z
    .array(
      z.tuple([
        z.string(),
        z.string(),
        z.number().nullable(),
        z.number().nullable(),
        z.string().nullable(),
        z.number().nullable().optional(),
      ]),
    )
    .default([]),
  // repeats for inter-annotator agreement and the answered pairs: species,
  // method, class, original answer, repeat answer, their annotators
  repeats: z
    .object({ total: z.number(), answered: z.number() })
    .default({ total: 0, answered: 0 }),
  // claims in each season-sample (2a) stratum: species, method, class, claims
  pools: z
    .array(z.tuple([z.string(), z.string(), z.number(), z.number()]))
    .default([]),
  pairs: z
    .array(
      z.tuple([
        z.string(),
        z.string(),
        z.number().nullable(),
        z.string(),
        z.string(),
        z.string().nullable(),
        z.string().nullable(),
      ]),
    )
    .default([]),
  annotators: z.array(
    z.object({
      annotator: z.string(),
      answers: z.number(),
      today: z.number(),
      unsure_pct: pct,
      median_seconds: z.number().nullable(),
      timed: z.number(),
      filtered: z.number().default(0),
    }),
  ),
  // RIMBA: non-admin accounts with last login / last access (ISO, UTC)
  accounts: z
    .array(
      z.object({
        username: z.string(),
        name: z.string().nullable(),
        active: z.boolean(),
        last_login: z.string().nullable(),
        last_seen: z.string().nullable(),
      }),
    )
    .default([]),
});
export type Report = z.infer<typeof ReportSchema>;

/* RIMBA: clip given by the shared queue, with progress numbers. */
export const ClaimSchema = z.object({
  task: schemas.AnnotationTaskSchema.nullish(),
  done_by_me: z.number(),
  remaining: z.number(),
  total: z.number(),
});
export type Claim = z.infer<typeof ClaimSchema>;

export function registerAnnotationTasksAPI(
  instance: AxiosInstance,
  endpoints: typeof DEFAULT_ENDPOINTS = DEFAULT_ENDPOINTS,
) {
  async function createMany(
    annotationProject: types.AnnotationProject,
    clips: types.Clip[],
  ): Promise<types.AnnotationTask[]> {
    const response = await instance.post(
      endpoints.createMany,
      clips.map((clip) => clip.uuid),
      {
        params: {
          annotation_project_uuid: annotationProject.uuid,
        },
      },
    );
    return z.array(schemas.AnnotationTaskSchema).parse(response.data);
  }

  async function getMany(
    query: types.GetMany & types.AnnotationTaskFilter,
  ): Promise<types.Page<types.AnnotationTask>> {
    const params = GetMany(schemas.AnnotationTaskFilterSchema).parse(query);
    const response = await instance.get(endpoints.getMany, {
      params: {
        limit: params.limit,
        offset: params.offset,
        sort_by: params.sort_by,
        dataset__eq: params.dataset?.uuid,
        annotation_project__eq: params.annotation_project?.uuid,
        recording_tag__key: params.recording_tag?.key,
        recording_tag__value: params.recording_tag?.value,
        sound_event_annotation_tag__key: params.sound_event_annotation_tag?.key,
        sound_event_annotation_tag__value:
          params.sound_event_annotation_tag?.value,
        pending__eq: params.pending,
        assigned__eq: params.assigned,
        verified__eq: params.verified,
        rejected__eq: params.rejected,
        completed__eq: params.completed,
        assigned_to__eq: params.assigned_to?.id,
        search_recordings: params.search_recordings,
      },
    });
    return Page(schemas.AnnotationTaskSchema).parse(response.data);
  }

  async function getAnnotationTask(
    uuid: string,
  ): Promise<types.AnnotationTask> {
    const response = await instance.get(endpoints.get, {
      params: { annotation_task_uuid: uuid },
    });
    return schemas.AnnotationTaskSchema.parse(response.data);
  }

  async function getTaskAnnotations(
    annotationTask: types.AnnotationTask,
  ): Promise<types.ClipAnnotation> {
    const response = await instance.get(endpoints.getAnnotations, {
      params: {
        annotation_task_uuid: annotationTask.uuid,
      },
    });
    return schemas.ClipAnnotationSchema.parse(response.data);
  }

  async function deleteAnnotationTask(
    annotationTask: types.AnnotationTask,
  ): Promise<types.AnnotationTask> {
    const response = await instance.delete(endpoints.delete, {
      params: {
        annotation_task_uuid: annotationTask.uuid,
      },
    });
    return schemas.AnnotationTaskSchema.parse(response.data);
  }

  async function addBadge(
    annotationTask: types.AnnotationTask,
    state: types.AnnotationStatus,
  ): Promise<types.AnnotationTask> {
    const response = await instance.post(
      endpoints.addBadge,
      {},
      {
        params: {
          annotation_task_uuid: annotationTask.uuid,
          state,
        },
      },
    );
    return schemas.AnnotationTaskSchema.parse(response.data);
  }

  async function removeBadge(
    annotationTask: types.AnnotationTask,
    state: types.AnnotationStatus,
  ): Promise<types.AnnotationTask> {
    const response = await instance.delete(endpoints.removeBadge, {
      params: {
        annotation_task_uuid: annotationTask.uuid,
        state,
      },
    });
    return schemas.AnnotationTaskSchema.parse(response.data);
  }

  async function claim(
    annotationProject: types.AnnotationProject,
  ): Promise<Claim> {
    const response = await instance.post(
      endpoints.claim,
      {},
      { params: { annotation_project_uuid: annotationProject.uuid } },
    );
    return ClaimSchema.parse(response.data);
  }

  async function answer(
    annotationTask: types.AnnotationTask,
    value: string,
    opts: {
      reason?: string;
      trueSpecies?: string;
      listenBand?: string;
      listenTime?: string;
    } = {},
  ): Promise<types.AnnotationTask> {
    const response = await instance.post(
      endpoints.answer,
      {},
      {
        params: {
          annotation_task_uuid: annotationTask.uuid,
          value,
          reason: opts.reason,
          true_species: opts.trueSpecies,
          // RIMBA: box of the last filtered "Dengar pilihan" playback of this
          // clip, band ("<low>-<high>" Hz) and time span ("<start>-<end>" s),
          // kept for the admin report
          listen_band: opts.listenBand,
          listen_time: opts.listenTime,
        },
      },
    );
    return schemas.AnnotationTaskSchema.parse(response.data);
  }

  async function progress(
    annotationProject: types.AnnotationProject,
  ): Promise<Progress> {
    const response = await instance.get(endpoints.progress, {
      params: { annotation_project_uuid: annotationProject.uuid },
    });
    return ProgressSchema.parse(response.data);
  }

  async function recent(
    annotationProjectUuid: string,
    key: "alasan" | "spesies_benar",
  ): Promise<Recent> {
    const response = await instance.get(endpoints.recent, {
      params: { annotation_project_uuid: annotationProjectUuid, key },
    });
    return RecentSchema.parse(response.data);
  }

  async function mine(annotationProjectUuid: string): Promise<MyAnswer[]> {
    const response = await instance.get(endpoints.mine, {
      params: { annotation_project_uuid: annotationProjectUuid },
    });
    return z.array(MyAnswerSchema).parse(response.data);
  }

  async function report(annotationProjectUuid: string): Promise<Report> {
    const response = await instance.get(endpoints.report, {
      params: { annotation_project_uuid: annotationProjectUuid },
    });
    return ReportSchema.parse(response.data);
  }

  function reportCsvUrl(annotationProjectUuid: string): string {
    const base = instance.defaults.baseURL ?? "";
    return `${base}${endpoints.reportCsv}?annotation_project_uuid=${annotationProjectUuid}`;
  }

  return {
    claim,
    answer,
    progress,
    recent,
    mine,
    report,
    reportCsvUrl,
    createMany,
    getMany,
    get: getAnnotationTask,
    getAnnotations: getTaskAnnotations,
    delete: deleteAnnotationTask,
    addBadge,
    removeBadge,
  } as const;
}
