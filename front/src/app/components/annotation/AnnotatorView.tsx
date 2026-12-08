/* RIMBA: simple annotation page for annotators.
 *
 * One question per clip: is the sound inside the box the species on its label?
 * Yes / No / Not sure (keys 1, 2, 3). The answer is stored as a clip tag
 * ("jawaban": "ya" | "tidak" | "tidak yakin"), the task is marked completed and
 * the next clip opens. Clips come from a shared queue (POST
 * /annotation_tasks/claim/): each annotator gets the next clip nobody holds.
 * "Previous" walks back through the clips seen in this session. "Not sure" needs
 * a reason (tag "alasan": a fixed choice or typed); "No" needs what was heard
 * instead (tag "spesies_benar": a species picked or typed, "tidak tahu",
 * "bukan burung" or "tidak ada suara"); the box label itself is never changed. Box editing stays available but in small controls; metadata, filters, maps and settings are hidden. */
import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import classNames from "classnames";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useHotkeys } from "react-hotkeys-hook";

import useClipAnnotation from "@/app/hooks/api/useClipAnnotation";
import useAudioSettings from "@/app/hooks/settings/useAudioSettings";
import useSpectrogramSettings from "@/app/hooks/settings/useSpectrogramSettings";
import useViewSettings from "@/app/hooks/settings/useViewSettings";

import api from "@/app/api";

import useAnnotationTagPallete from "@/lib/hooks/annotation/useAnnotationTagPalette";

import type { Claim } from "@/lib/api/annotation_tasks";
import { localized, t, tagValue } from "@/lib/i18n";
import type {
  AnnotationProject,
  AnnotationTask,
  ClipAnnotation,
} from "@/lib/types";

import ClipAnnotationNotes from "../clip_annotations/ClipAnnotationNotes";
import ClipAnnotationSpectrogram from "./AnnotationClip";

export const ANSWER_KEY = "jawaban";
export const SPECIES_KEY = "species";
export const REASON_KEY = "alasan";
export const TRUE_SPECIES_KEY = "spesies_benar";
const ANSWERS = [
  {
    value: "ya",
    label: "Ya",
    hotkey: "1",
    className: "bg-emerald-700 hover:bg-emerald-800 text-white",
  },
  {
    value: "tidak",
    label: "Tidak",
    hotkey: "2",
    className: "bg-red-700 hover:bg-red-800 text-white",
  },
  {
    value: "tidak yakin",
    label: "Tidak yakin",
    hotkey: "3",
    className: "bg-amber-500 hover:bg-amber-600 text-stone-900",
  },
] as const;

type QueueState = {
  stack: AnnotationTask[];
  pos: number;
  claim: Claim | null;
  loading: boolean;
};

export default function AnnotatorView({
  annotationProject,
}: {
  annotationProject: AnnotationProject;
}) {
  const audioSettings = useAudioSettings();
  const spectrogramSettings = useSpectrogramSettings();
  const viewSettings = useViewSettings();
  const tagPalette = useAnnotationTagPallete();
  const [q, setQ] = useState<QueueState>({
    stack: [],
    pos: -1,
    claim: null,
    loading: true,
  });
  const [showHelp, setShowHelp] = useState(false);

  const claimNext = useCallback(async () => {
    setQ((s) => ({ ...s, loading: true }));
    try {
      const claim = await api.annotationTasks.claim(annotationProject);
      setQ((s) => {
        const stack = s.stack.filter((t) => t.uuid !== claim.task?.uuid);
        if (claim.task != null) stack.push(claim.task);
        return {
          stack,
          pos: claim.task != null ? stack.length - 1 : stack.length,
          claim,
          loading: false,
        };
      });
    } catch {
      toast.error(
        t("Gagal mengambil klip berikutnya. Coba muat ulang halaman."),
      );
      setQ((s) => ({ ...s, loading: false }));
    }
  }, [annotationProject]);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    claimNext();
  }, [claimNext]);

  const task = q.pos >= 0 && q.pos < q.stack.length ? q.stack[q.pos] : null;
  const goPrev = useCallback(
    () => setQ((s) => ({ ...s, pos: Math.max(0, s.pos - 1) })),
    [],
  );
  const goNext = useCallback(() => {
    if (q.pos < q.stack.length - 1) setQ((s) => ({ ...s, pos: s.pos + 1 }));
    else claimNext();
  }, [q.pos, q.stack.length, claimNext]);
  const replaceTask = useCallback(
    (t: AnnotationTask) =>
      setQ((s) => ({
        ...s,
        stack: s.stack.map((x) => (x.uuid === t.uuid ? t : x)),
      })),
    [],
  );

  const dropTask = useCallback(
    (t: AnnotationTask) =>
      setQ((s) => {
        const stack = s.stack.filter((x) => x.uuid !== t.uuid);
        return { ...s, stack, pos: Math.min(s.pos, stack.length - 1) };
      }),
    [],
  );

  const annotations = useQuery<ClipAnnotation>({
    // the task object only changes its badges; the uuid identifies the clip
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    queryKey: ["annotation_task", task?.uuid, "annotations"],
    queryFn: () => api.annotationTasks.getAnnotations(task!),
    enabled: task != null,
  });

  const c = q.claim;
  return (
    <div className="flex flex-col gap-4 max-w-6xl mx-auto">
      <div className="flex flex-row flex-wrap items-center gap-4">
        <button
          type="button"
          className="rounded-md border border-stone-300 px-3 py-1 hover:bg-stone-200 disabled:opacity-40 dark:border-stone-600 dark:hover:bg-stone-700"
          onClick={goPrev}
          disabled={q.pos <= 0}
        >
          {t("← Sebelumnya")}
        </button>
        <div className="flex flex-col grow min-w-48">
          <span className="text-sm text-stone-600 dark:text-stone-400">
            {c
              ? t(
                  "Kamu sudah menjawab {mine} · sisa proyek {left} dari {total}",
                  {
                    mine: c.done_by_me,
                    left: c.remaining,
                    total: c.total,
                  },
                )
              : "…"}
          </span>
          <div className="h-2 w-full rounded-full bg-stone-200 dark:bg-stone-700">
            <div
              className="h-2 rounded-full bg-emerald-600"
              style={{
                width: `${c && c.total ? (100 * (c.total - c.remaining)) / c.total : 0}%`,
              }}
            />
          </div>
        </div>
        <button
          type="button"
          className="rounded-md border border-stone-300 px-3 py-1 hover:bg-stone-200 disabled:opacity-40 dark:border-stone-600 dark:hover:bg-stone-700"
          onClick={goNext}
          disabled={q.loading}
        >
          {t("Berikutnya →")}
        </button>
        {annotationProject.annotation_instructions ? (
          <button
            type="button"
            className="text-emerald-700 underline dark:text-emerald-300"
            onClick={() => setShowHelp((s) => !s)}
          >
            {showHelp ? t("Tutup petunjuk") : t("Petunjuk")}
          </button>
        ) : null}
      </div>
      {showHelp && (
        <div className="flex flex-col gap-1 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200">
          {localized(annotationProject.annotation_instructions ?? "")
            .split("\n")
            .map((line, i) =>
              line.trim() === "" ? (
                <div key={i} className="h-2" />
              ) : /^[A-Z][A-Z ]+\b/.test(line) ? (
                <p
                  key={i}
                  className="font-bold text-emerald-800 dark:text-emerald-300"
                >
                  {line}
                </p>
              ) : (
                <p key={i}>{line}</p>
              ),
            )}
        </div>
      )}
      {task == null ? (
        <div className="p-8 text-center text-stone-500 dark:text-stone-400">
          {q.loading
            ? t("Memuat klip…")
            : t("Tidak ada klip tersisa untukmu. Terima kasih!")}
        </div>
      ) : annotations.data == null ? (
        <div className="p-8 text-center text-stone-500 dark:text-stone-400">
          {t("Memuat klip…")}
        </div>
      ) : (
        <>
          <ClipAnnotationSpectrogram
            key={annotations.data.uuid}
            clipAnnotation={annotations.data}
            audioSettings={audioSettings}
            viewSettings={viewSettings}
            spectrogramSettings={spectrogramSettings}
            tagPalette={tagPalette}
            simple
          />
          <AnswerPanel
            key={task.uuid}
            annotationProject={annotationProject}
            task={task}
            clipAnnotation={annotations.data}
            onDone={(t) => {
              replaceTask(t);
              goNext();
            }}
            onSkip={() => {
              dropTask(task);
              claimNext();
            }}
          />
        </>
      )}
    </div>
  );
}

const REASONS = [
  { value: "samar", label: "Suara samar / jauh", hotkey: "1" },
  { value: "tumpang tindih", label: "Tumpang tindih dengan suara lain", hotkey: "2" },
  { value: "mirip spesies lain", label: "Mirip spesies lain", hotkey: "3" },
] as const;
// after "Tidak": what was heard, when it is not a species name
const NOT_SPECIES = [
  { value: "tidak tahu", label: "Burung lain, spesiesnya tidak tahu", hotkey: "1" },
  { value: "bukan burung", label: "Bukan suara burung", hotkey: "2" },
  { value: "tidak ada suara", label: "Tidak ada suara di kotak", hotkey: "3" },
] as const;

// label values that are not species names (fixed choices, older placeholders)
const NOT_A_SPECIES = new Set<string>([
  ...NOT_SPECIES.map((n) => n.value),
  "tidak dikenal",
  "spesies lain",
]);

/* RIMBA: text field with suggestions for the second answer step. The annotator's
 * own recent values come first, then the team's and the extra list. When the field
 * is empty, keys 1-3 pick the fixed choices and Esc goes back, so the keyboard
 * flow stays "2 then type" or "2 then 1-3". A typed value that matches a
 * suggestion apart from case is saved with the suggestion's spelling. */
function TextPick({
  mine,
  others,
  placeholder,
  disabled,
  onPick,
  onKey,
  onBack,
}: {
  mine: string[];
  others: string[];
  placeholder: string;
  disabled: boolean;
  onPick: (value: string) => void;
  onKey: (key: "1" | "2" | "3") => void;
  onBack: () => void;
}) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // after the key that opened this step has been handled
    const id = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(id);
  }, []);
  const all = useMemo(() => Array.from(new Set([...mine, ...others])), [mine, others]);
  const q = text.trim().toLowerCase();
  const matches = useMemo(
    () =>
      (q
        ? all.filter(
            (v) => v.toLowerCase().includes(q) || tagValue(v).toLowerCase().includes(q),
          )
        : mine
      ).slice(0, 8),
    [all, mine, q],
  );
  const pick = (value: string) => {
    const v = value.split(/\s+/).filter(Boolean).join(" ");
    if (!v) return;
    onPick(all.find((s) => s.toLowerCase() === v.toLowerCase()) ?? v);
  };
  return (
    <div className="flex w-full max-w-xl flex-row items-center gap-2">
      <div className="relative flex-1">
        <input
          ref={inputRef}
          type="text"
          value={text}
          disabled={disabled}
          maxLength={200}
          placeholder={placeholder}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setHi(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (text === "" && (e.key === "1" || e.key === "2" || e.key === "3")) {
              e.preventDefault();
              onKey(e.key);
            } else if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setHi((h) => Math.min(h + 1, matches.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHi((h) => Math.max(h - 1, -1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              pick(open && hi >= 0 && matches[hi] ? matches[hi] : text);
            } else if (e.key === "Escape") {
              e.preventDefault();
              // with text typed, Esc first closes the list; an empty field goes back
              if (text !== "" && open && matches.length > 0) setOpen(false);
              else onBack();
            }
          }}
          className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-emerald-400 dark:border-stone-600 dark:bg-stone-900"
        />
        {open && matches.length > 0 && (
          <ul className="absolute bottom-full z-[70] mb-1 max-h-64 w-full overflow-auto rounded-md border border-stone-300 bg-white py-1 shadow-lg dark:border-stone-600 dark:bg-stone-800">
            {matches.map((m, i) => (
              <li key={m}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(m);
                  }}
                  className={classNames(
                    "w-full px-3 py-1.5 text-left text-sm",
                    i === hi
                      ? "bg-emerald-100 dark:bg-emerald-900"
                      : "hover:bg-stone-100 dark:hover:bg-stone-700",
                  )}
                >
                  {tagValue(m)}
                  {mine.includes(m) && (
                    <span className="ml-2 text-xs text-stone-400">{t("pernah kamu pakai")}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        disabled={disabled || !q}
        onClick={() => pick(text)}
        className="rounded-md bg-stone-700 px-3 py-2 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
      >
        {t("Simpan")}{" "}
        <kbd className="ml-1 rounded bg-black/20 px-1 text-xs font-normal [@media(hover:none)]:hidden">
          Enter
        </kbd>
      </button>
    </div>
  );
}

function Chips({
  values,
  disabled,
  onPick,
}: {
  values: string[];
  disabled: boolean;
  onPick: (value: string) => void;
}) {
  if (values.length === 0) return null;
  return (
    <div className="flex flex-row flex-wrap items-center gap-2">
      {values.map((v) => (
        <button
          key={v}
          type="button"
          disabled={disabled}
          onClick={() => onPick(v)}
          className="rounded-md border border-stone-300 bg-stone-50 px-2 py-1 text-sm font-semibold hover:bg-stone-200 disabled:opacity-60 dark:border-stone-600 dark:bg-stone-700 dark:hover:bg-stone-600"
        >
          {tagValue(v)}
        </button>
      ))}
    </div>
  );
}

function AnswerPanel({
  annotationProject,
  task,
  clipAnnotation,
  onDone,
  onSkip,
}: {
  annotationProject: AnnotationProject;
  task: AnnotationTask;
  clipAnnotation: ClipAnnotation;
  onDone: (task: AnnotationTask) => void;
  onSkip: () => void;
}) {
  const { data = clipAnnotation, refetch } = useClipAnnotation({
    uuid: clipAnnotation.uuid,
    clipAnnotation,
  });
  const [busy, setBusy] = useState(false);
  // second step: "tidak" asks what was heard instead, "tidak yakin" asks why;
  // both are required
  const [pending, setPending] = useState<null | "tidak" | "tidak yakin">(null);
  const projectUuid = annotationProject.uuid;
  const { data: recentSpecies, refetch: refetchSpecies } = useQuery({
    queryKey: ["rimba-recent", projectUuid, TRUE_SPECIES_KEY],
    queryFn: () => api.annotationTasks.recent(projectUuid, TRUE_SPECIES_KEY),
  });
  const { data: recentReasons, refetch: refetchReasons } = useQuery({
    queryKey: ["rimba-recent", projectUuid, REASON_KEY],
    queryFn: () => api.annotationTasks.recent(projectUuid, REASON_KEY),
  });

  const soundEvents = data.sound_events ?? [];
  const labels = useMemo(() => {
    const vals = new Set<string>();
    for (const se of soundEvents)
      for (const t of se.tags ?? [])
        if (t.key === SPECIES_KEY) vals.add(t.value);
    return Array.from(vals);
  }, [soundEvents]);
  const tagOf = (key: string) => data.tags?.find((t) => t.key === key)?.value;
  const answer = tagOf(ANSWER_KEY);
  const savedReason = tagOf(REASON_KEY);
  const savedSpecies = tagOf(TRUE_SPECIES_KEY);
  const projectSpecies = useMemo(
    () =>
      (annotationProject.tags ?? [])
        .filter((t) => t.key === SPECIES_KEY && !labels.includes(t.value))
        .map((t) => t.value)
        .filter((v) => !NOT_A_SPECIES.has(v)),
    [annotationProject.tags, labels],
  );
  const notLabel = (v: string) => !labels.includes(v);
  const mySpecies = (recentSpecies?.mine ?? []).filter(notLabel);
  const otherSpecies = [...(recentSpecies?.team ?? []), ...projectSpecies].filter(notLabel);
  const myReasons = recentReasons?.mine ?? [];
  const otherReasons = recentReasons?.team ?? [];

  const submit = useCallback(
    async (
      value: string,
      opts: { reason?: string; trueSpecies?: string } = {},
    ) => {
      if (busy) return;
      setBusy(true);
      try {
        const updated = await api.annotationTasks.answer(task, value, opts);
        await refetch();
        setPending(null);
        if (opts.trueSpecies) refetchSpecies();
        if (opts.reason) refetchReasons();
        onDone(updated);
      } catch (e) {
        if (isAxiosError(e) && e.response?.status === 409) {
          toast.error(
            t(
              "Klip ini sudah dialihkan ke anotator lain karena terlalu lama dibuka. Lanjut ke klip berikutnya.",
            ),
          );
          setPending(null);
          onSkip();
        } else {
          toast.error(t("Gagal menyimpan jawaban. Coba lagi."));
        }
      } finally {
        setBusy(false);
      }
    },
    [busy, task, refetch, onDone, onSkip, refetchSpecies, refetchReasons],
  );

  const press = useCallback(
    (key: "1" | "2" | "3") => {
      if (pending === "tidak yakin") {
        const r = REASONS.find((r) => r.hotkey === key);
        if (r) submit("tidak yakin", { reason: r.value });
        return;
      }
      if (pending === "tidak") {
        const n = NOT_SPECIES.find((n) => n.hotkey === key);
        if (n) submit("tidak", { trueSpecies: n.value });
        return;
      }
      if (key === "1") submit("ya");
      else if (key === "2") setPending("tidak");
      else setPending("tidak yakin");
    },
    [pending, submit],
  );

  // preventDefault: the key that opens a step must not land in its text field
  useHotkeys("1", () => press("1"), { preventDefault: true }, [press]);
  useHotkeys("2", () => press("2"), { preventDefault: true }, [press]);
  useHotkeys("3", () => press("3"), { preventDefault: true }, [press]);
  useHotkeys("escape", () => setPending(null), []);

  const labelText = labels.length > 0 ? labels.join(" / ") : t("(tanpa label)");
  const savedText = answer
    ? tagValue(answer) +
      (savedReason ? ` · ${tagValue(savedReason)}` : "") +
      (savedSpecies ? ` · ${tagValue(savedSpecies)}` : "")
    : null;

  const btn =
    "rounded-lg px-4 py-2 text-base font-semibold shadow-sm disabled:opacity-50 focus:outline-none focus:ring-4 focus:ring-emerald-300";
  const back = (
    <button
      type="button"
      onClick={() => setPending(null)}
      className="text-sm text-stone-500 underline"
    >
      {t("Kembali")} <kbd className="[@media(hover:none)]:hidden">Esc</kbd>
    </button>
  );

  return (
    <>
      {/* the question and the answer buttons stay pinned to the bottom of the window */}
      <div className="sticky bottom-0 z-[60] -mx-1 flex flex-col gap-3 rounded-lg border border-stone-200 bg-white/95 p-4 shadow-[0_-6px_16px_-8px_rgba(0,0,0,0.25)] backdrop-blur dark:border-stone-700 dark:bg-stone-800/95">
        {pending === null && (
          <>
            <p className="text-lg">
              {t("Apakah suara di dalam kotak adalah")}{" "}
              <span className="font-bold">{labelText}</span>?
            </p>
            <div className="flex flex-row flex-wrap items-center gap-3">
              {ANSWERS.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  disabled={busy}
                  onClick={() => press(a.hotkey)}
                  className={classNames(
                    "min-w-32 rounded-lg px-5 py-2.5 text-lg font-bold shadow-sm disabled:opacity-50 focus:outline-none focus:ring-4 focus:ring-emerald-300",
                    a.className,
                    answer === a.value &&
                      "ring-4 ring-offset-2 ring-stone-900 dark:ring-stone-100",
                  )}
                >
                  {t(a.label)}{" "}
                  <kbd className="ml-1 rounded bg-black/15 px-1.5 text-sm font-normal [@media(hover:none)]:hidden">
                    {a.hotkey}
                  </kbd>
                </button>
              ))}
              {savedText && (
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  {t('Jawaban tersimpan: "{a}".', { a: savedText })}
                </p>
              )}
            </div>
          </>
        )}
        {pending === "tidak yakin" && (
          <>
            <p className="text-lg">
              <span className="font-bold">{t("Tidak yakin")}</span>
              {": "}
              {t("kenapa? Pilih salah satu atau ketik alasanmu.")}
            </p>
            <div className="flex flex-row flex-wrap items-center gap-3">
              {REASONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  disabled={busy}
                  onClick={() => submit("tidak yakin", { reason: r.value })}
                  className={classNames(btn, "bg-amber-500 hover:bg-amber-600 text-stone-900")}
                >
                  {t(r.label)}{" "}
                  <kbd className="ml-1 rounded bg-black/15 px-1.5 text-sm font-normal [@media(hover:none)]:hidden">
                    {r.hotkey}
                  </kbd>
                </button>
              ))}
            </div>
            <TextPick
              mine={myReasons}
              others={otherReasons}
              placeholder={t("atau ketik alasan lain…")}
              disabled={busy}
              onPick={(v) => submit("tidak yakin", { reason: v })}
              onKey={press}
              onBack={() => setPending(null)}
            />
            <Chips
              values={myReasons.slice(0, 6)}
              disabled={busy}
              onPick={(v) => submit("tidak yakin", { reason: v })}
            />
            {back}
          </>
        )}
        {pending === "tidak" && (
          <>
            <p className="text-lg">
              <span className="font-bold">{t("Tidak")}</span>
              {". "}
              {t("Kalau bukan {s}, apa yang terdengar di dalam kotak?", { s: labelText })}
            </p>
            <div className="flex flex-row flex-wrap items-center gap-3">
              {NOT_SPECIES.map((n) => (
                <button
                  key={n.value}
                  type="button"
                  disabled={busy}
                  onClick={() => submit("tidak", { trueSpecies: n.value })}
                  className={classNames(btn, "bg-red-700 hover:bg-red-800 text-white")}
                >
                  {t(n.label)}{" "}
                  <kbd className="ml-1 rounded bg-black/15 px-1.5 text-sm font-normal [@media(hover:none)]:hidden">
                    {n.hotkey}
                  </kbd>
                </button>
              ))}
            </div>
            <TextPick
              mine={mySpecies}
              others={otherSpecies}
              placeholder={t("atau ketik nama spesies yang terdengar…")}
              disabled={busy}
              onPick={(v) => submit("tidak", { trueSpecies: v })}
              onKey={press}
              onBack={() => setPending(null)}
            />
            <Chips
              values={(mySpecies.length > 0 ? mySpecies : projectSpecies).slice(0, 8)}
              disabled={busy}
              onPick={(v) => submit("tidak", { trueSpecies: v })}
            />
            {back}
          </>
        )}
      </div>
      <div className="flex flex-col gap-2 rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-700 dark:bg-stone-800">
        <details className="text-sm">
          <summary className="cursor-pointer text-emerald-700 underline dark:text-emerald-300 w-fit">
            {t("Catatan (opsional)")}
          </summary>
          <div className="mt-2">
            <ClipAnnotationNotes clipAnnotation={data} />
          </div>
        </details>
      </div>
    </>
  );
}
