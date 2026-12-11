/* RIMBA: simple annotation page for annotators.
 *
 * One question per clip: is the sound inside the box the species on its label?
 * Yes / No / Not sure (keys 1, 2, 3). The answer is stored as a clip tag
 * ("jawaban": "ya" | "tidak" | "tidak yakin") and the task is marked completed.
 * The clip stays open with the saved answer (it can still be changed) until the
 * annotator presses "Next" or →; "Jawabanku" lists every clip they answered, and
 * any of them can be reopened and corrected. Clips come from a shared queue (POST
 * /annotation_tasks/claim/): each annotator gets the next clip nobody holds.
 * "Previous" walks back through the clips seen in this session. "Not sure" needs
 * a reason (tag "alasan": a fixed choice or typed); "No" needs what was heard
 * instead (tag "spesies_benar": a species picked or typed, "tidak tahu",
 * "bukan burung" or "tidak ada suara"); the box label itself is never changed. The box (3 s BirdNET window) cannot be
 * edited and the whole 6 s clip is shown. Species labels carry their scientific
 * name. Metadata, filters, maps and settings are hidden. "Dengar pilihan" plays a
 * box the annotator drags on the spectrogram, band-passed to its frequencies; the
 * band of the last such playback goes with the answer (listen_band). */
import {
  ChatBubbleLeftEllipsisIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClipboardDocumentListIcon,
  QuestionMarkCircleIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import classNames from "classnames";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ComponentType, ReactNode, SVGProps } from "react";
import toast from "react-hot-toast";
import { useHotkeys } from "react-hotkeys-hook";

import useClipAnnotation from "@/app/hooks/api/useClipAnnotation";
import useAudioSettings from "@/app/hooks/settings/useAudioSettings";
import useSpectrogramSettings from "@/app/hooks/settings/useSpectrogramSettings";
import useViewSettings from "@/app/hooks/settings/useViewSettings";

import api from "@/app/api";
import UserContext from "@/app/contexts/user";

import SpeciesName from "@/lib/components/SpeciesName";

import useAnnotationTagPallete from "@/lib/hooks/annotation/useAnnotationTagPalette";

import type { Claim, MyAnswer } from "@/lib/api/annotation_tasks";
import { locale, localized, num, t, tagValue } from "@/lib/i18n";
import {
  WAY_CANGUK,
  commonFromScientific,
  scientific,
  speciesText,
  sumatran,
} from "@/lib/species_names";
import type {
  AnnotationProject,
  AnnotationTask,
  ClipAnnotation,
} from "@/lib/types";

import ClipAnnotationNotes from "../clip_annotations/ClipAnnotationNotes";
import { useFeatureIntro } from "../intro/FeatureIntroGate";
import ClipAnnotationSpectrogram from "./AnnotationClip";
import { bandText, timeText } from "./ListenSelection";

export const ANSWER_KEY = "jawaban";
export const SPECIES_KEY = "species";
export const REASON_KEY = "alasan";
export const TRUE_SPECIES_KEY = "spesies_benar";
const ANSWERS = [
  {
    value: "ya",
    label: "Ya",
    hotkey: "1",
    tone: "ya",
  },
  {
    value: "tidak",
    label: "Tidak",
    hotkey: "2",
    tone: "tidak",
  },
  {
    value: "tidak yakin",
    label: "Tidak yakin",
    hotkey: "3",
    tone: "ragu",
  },
] as const;

type QueueState = {
  stack: AnnotationTask[];
  pos: number;
  claim: Claim | null;
  loading: boolean;
};

const TONES = {
  ya: "bg-emerald-700 text-white hover:bg-emerald-800",
  tidak: "bg-red-700 text-white hover:bg-red-800",
  ragu: "bg-amber-400 text-stone-900 hover:bg-amber-500",
} as const;
type Tone = keyof typeof TONES;

/* RIMBA: one answer button for every step (Yes/No/Not sure and the follow-up
 * choices), so they all share one size (Rifqi, 10 Dec 2026). Buttons sit in an
 * equal-column grid and fill their cell; long labels wrap inside. */
function Choice({
  tone,
  hotkey,
  selected = false,
  disabled,
  onClick,
  children,
}: {
  tone: Tone;
  hotkey: string;
  selected?: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={selected}
      className={classNames(
        "flex h-full min-h-[3.25rem] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-base font-semibold leading-snug shadow-sm transition focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 active:scale-[0.98] disabled:opacity-50",
        TONES[tone],
        selected &&
          "ring-4 ring-stone-900 ring-offset-2 dark:ring-stone-100 dark:ring-offset-stone-800",
      )}
    >
      <span>{children}</span>
      <kbd className="hidden rounded-md bg-black/15 px-1.5 py-0.5 text-xs font-medium sm:inline [@media(hover:none)]:hidden">
        {hotkey}
      </kbd>
    </button>
  );
}

/** A toolbar button that opens and closes a panel (pressed = panel open). */
function ToggleButton({
  pressed,
  onClick,
  icon: Icon,
  label,
  badge,
}: {
  pressed: boolean;
  onClick: () => void;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  badge?: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-expanded={pressed}
      onClick={onClick}
      className={classNames(
        "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
        pressed
          ? "border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-900/40 dark:text-emerald-200"
          : "border-stone-300 bg-white text-stone-700 hover:border-emerald-600 hover:text-emerald-800 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200 dark:hover:border-emerald-500 dark:hover:text-emerald-200",
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {label}
      {badge != null ? (
        <span className="min-w-[1.5rem] rounded-full bg-emerald-700 px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-white dark:bg-emerald-600">
          {num(badge)}
        </span>
      ) : null}
      <ChevronDownIcon
        className={classNames(
          "h-3.5 w-3.5 transition-transform",
          pressed && "rotate-180",
        )}
        aria-hidden="true"
      />
    </button>
  );
}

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
  // the dashboard links here with ?mine=1 to open the list of own answers
  const [showMine, setShowMine] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("mine") === "1",
  );
  const queryClient = useQueryClient();
  const user = useContext(UserContext);
  const intro = useFeatureIntro();
  // box (band and time span) of the last filtered "Dengar pilihan" playback,
  // per clip (task uuid)
  const [listened, setListened] = useState<{
    task: string;
    band: string;
    time: string;
  } | null>(null);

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

  const goPrev = useCallback(
    () => setQ((s) => ({ ...s, pos: Math.max(0, s.pos - 1) })),
    [],
  );
  const task = q.pos >= 0 && q.pos < q.stack.length ? q.stack[q.pos] : null;
  const answered =
    task?.status_badges?.some((b) => b.state === "completed") ?? false;
  const goNext = useCallback(() => {
    if (q.pos < q.stack.length - 1) setQ((s) => ({ ...s, pos: s.pos + 1 }));
    // the server hands back the clip I hold until it is answered, so asking
    // for a new one here would only reload the same clip
    else if (task != null && !answered)
      toast(t("Jawab klip ini dulu. Kalau ragu, pilih Tidak yakin."), {
        id: "answer-first",
      });
    else claimNext();
  }, [q.pos, q.stack.length, task, answered, claimNext]);
  // reopen a clip answered earlier (from "Jawabanku") to look at it or correct it
  const openTask = useCallback(async (uuid: string) => {
    try {
      const task = await api.annotationTasks.get(uuid);
      setQ((s) => {
        const stack = s.stack.filter((x) => x.uuid !== task.uuid);
        stack.push(task);
        return { ...s, stack, pos: stack.length - 1 };
      });
      // the list stays open so the annotator can go through answers one by
      // one; the clip opens below it and the row is highlighted
    } catch {
      toast.error(t("Gagal membuka klip. Coba lagi."));
    }
  }, []);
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

  useHotkeys("right", () => !q.loading && goNext(), {}, [q.loading, goNext]);
  useHotkeys("left", goPrev, {}, [goPrev]);

  const c = q.claim;
  return (
    <div className="flex flex-col gap-4 max-w-6xl mx-auto">
      <div className="flex flex-row flex-wrap items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <button
          type="button"
          className="inline-flex h-9 items-center rounded-lg border border-stone-300 px-3 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-100 disabled:opacity-40 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-700"
          onClick={goPrev}
          disabled={q.pos <= 0}
        >
          {t("← Sebelumnya")}
        </button>
        <div className="order-first flex min-w-48 grow basis-full flex-col gap-1 sm:order-none sm:basis-0">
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
          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
            <div
              className="h-2 rounded-full bg-emerald-600 transition-[width] duration-500"
              style={{
                width: `${c && c.total ? (100 * (c.total - c.remaining)) / c.total : 0}%`,
              }}
            />
          </div>
        </div>
        <button
          type="button"
          className={classNames(
            "inline-flex h-9 items-center rounded-lg px-3 text-sm transition-colors disabled:opacity-40",
            answered
              ? "bg-emerald-700 font-bold text-white shadow-sm hover:bg-emerald-800"
              : "border border-stone-300 font-medium text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-700",
          )}
          onClick={goNext}
          disabled={q.loading}
        >
          {t("Berikutnya →")}
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton
            pressed={showMine}
            onClick={() => setShowMine((s) => !s)}
            icon={ClipboardDocumentListIcon}
            label={t("Jawabanku")}
            badge={c?.done_by_me ?? 0}
          />
          <ToggleButton
            pressed={showHelp}
            onClick={() => setShowHelp((s) => !s)}
            icon={QuestionMarkCircleIcon}
            label={t("Petunjuk")}
          />
          <button
            type="button"
            onClick={() => intro.replay()}
            title={t("Buka lagi latihan fitur terbaru")}
            className="relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-3 text-sm font-medium text-amber-900 shadow-sm transition-colors hover:border-amber-500 hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 dark:border-amber-700/60 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-900/50"
          >
            <SparklesIcon className="h-4 w-4" aria-hidden="true" />
            {t("Fitur baru")}
            {intro.fresh && (
              <span
                className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-stone-800"
                aria-label={t("belum dicoba")}
              />
            )}
          </button>
        </div>
      </div>
      {user?.is_test && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-dashed border-sky-300 bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:border-sky-700 dark:bg-sky-950/40 dark:text-sky-200">
          <span className="rounded-full bg-sky-600 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-white">
            {t("Akun uji")}
          </span>
          <span>
            {t(
              "Jawaban, catatan, dan klip yang kamu pegang tidak terlihat anotator lain dan tidak masuk Laporan. Klip diambil dari ujung antrean; kalau anotator lain kemudian mendapat klip itu, jawabanmu di klip itu dihapus.",
            )}
          </span>
        </div>
      )}
      {showHelp && (
        <div className="flex flex-col gap-1 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-stone-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200">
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
          {annotationProject.annotation_instructions ? (
            <div className="h-2" />
          ) : null}
          <ListenHelp />
          <div className="h-2" />
          <NotesHelp />
        </div>
      )}
      {showMine && (
        <MyAnswers
          projectUuid={annotationProject.uuid}
          current={task?.uuid}
          onOpen={openTask}
        />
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
            onListen={(b) =>
              setListened({
                task: task.uuid,
                band: bandText(b),
                time: timeText(b),
              })
            }
          />
          <AnswerPanel
            key={task.uuid}
            annotationProject={annotationProject}
            task={task}
            clipAnnotation={annotations.data}
            answered={answered}
            listenBand={
              listened?.task === task.uuid ? listened.band : undefined
            }
            listenTime={
              listened?.task === task.uuid ? listened.time : undefined
            }
            onDone={(t, first) => {
              // stay on this clip: the annotator moves on with "Next" or →
              replaceTask(t);
              if (first)
                setQ((s) =>
                  s.claim
                    ? {
                        ...s,
                        claim: {
                          ...s.claim,
                          done_by_me: s.claim.done_by_me + 1,
                          remaining: Math.max(0, s.claim.remaining - 1),
                        },
                      }
                    : s,
                );
              queryClient.invalidateQueries({
                queryKey: ["rimba-mine", annotationProject.uuid],
              });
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
  {
    value: "tumpang tindih",
    label: "Tumpang tindih dengan suara lain",
    hotkey: "2",
  },
  { value: "mirip spesies lain", label: "Mirip spesies lain", hotkey: "3" },
] as const;
// after "Tidak": what was heard, when it is not a species name
const NOT_SPECIES = [
  {
    value: "tidak tahu",
    label: "Burung lain, spesiesnya tidak tahu",
    hotkey: "1",
  },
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
  const all = useMemo(
    () => Array.from(new Set([...mine, ...others])),
    [mine, others],
  );
  const q = text.trim().toLowerCase();
  const matches = useMemo(
    () =>
      (q
        ? all.filter(
            (v) =>
              v.toLowerCase().includes(q) ||
              tagValue(v).toLowerCase().includes(q) ||
              (scientific(v) ?? "").toLowerCase().includes(q),
          )
        : mine
      ).slice(0, 8),
    [all, mine, q],
  );
  const pick = (value: string) => {
    const v = value.split(/\s+/).filter(Boolean).join(" ");
    if (!v) return;
    onPick(
      sumatran(
        all.find((s) => s.toLowerCase() === v.toLowerCase()) ??
          commonFromScientific(v) ??
          v,
      ),
    );
  };
  return (
    <div className="flex w-full flex-row items-center gap-2">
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
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (
              text === "" &&
              (e.key === "1" || e.key === "2" || e.key === "3")
            ) {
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
          className="h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-base placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 dark:border-stone-600 dark:bg-stone-900"
        />
        {open && matches.length > 0 && (
          <ul className="absolute bottom-full z-[70] mb-1 max-h-64 w-full overflow-auto rounded-xl border border-stone-300 bg-white py-1 shadow-lg dark:border-stone-600 dark:bg-stone-800">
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
                  <SpeciesName value={m} />
                  {mine.includes(m) && (
                    <span className="ml-2 text-xs text-stone-400">
                      {t("pernah kamu pakai")}
                    </span>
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
        className="inline-flex h-11 shrink-0 items-center rounded-xl bg-stone-800 px-4 text-sm font-semibold text-white transition-colors hover:bg-stone-900 disabled:opacity-40 dark:bg-stone-600 dark:hover:bg-stone-500"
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
          className="rounded-full border border-stone-300 bg-white px-3 py-1 text-sm font-medium transition-colors hover:border-emerald-600 hover:bg-emerald-50 disabled:opacity-60 dark:border-stone-600 dark:bg-stone-700 dark:hover:bg-stone-600"
        >
          <SpeciesName value={v} />
        </button>
      ))}
    </div>
  );
}

function AnswerPanel({
  annotationProject,
  task,
  clipAnnotation,
  answered,
  listenBand,
  listenTime,
  onDone,
  onSkip,
}: {
  annotationProject: AnnotationProject;
  task: AnnotationTask;
  clipAnnotation: ClipAnnotation;
  /** the clip already has an answer (from this annotator) */
  answered: boolean;
  /** band ("<low>-<high>" Hz) of the last filtered "Dengar pilihan" playback */
  listenBand?: string;
  listenTime?: string;
  /** first: the clip had no answer before */
  onDone: (task: AnnotationTask, first: boolean) => void;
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
  const otherSpecies = [
    ...(recentSpecies?.team ?? []),
    ...projectSpecies,
    ...WAY_CANGUK,
  ].filter(notLabel);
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
        const updated = await api.annotationTasks.answer(task, value, {
          ...opts,
          listenBand,
          listenTime,
        });
        await refetch();
        setPending(null);
        if (opts.trueSpecies) refetchSpecies();
        if (opts.reason) refetchReasons();
        onDone(updated, !answered && answer == null);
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
    [
      busy,
      task,
      refetch,
      onDone,
      onSkip,
      refetchSpecies,
      refetchReasons,
      answered,
      answer,
      listenBand,
      listenTime,
    ],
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

  const labelText =
    labels.length > 0
      ? labels.map(speciesText).join(" / ")
      : t("(tanpa label)");
  const labelNode =
    labels.length > 0
      ? labels.map((l, i) => (
          <span key={l}>
            {i > 0 && " / "}
            <SpeciesName value={l} />
          </span>
        ))
      : t("(tanpa label)");
  const savedText = answer
    ? tagValue(answer) +
      (savedReason ? ` · ${tagValue(savedReason)}` : "") +
      (savedSpecies
        ? ` · ${scientific(savedSpecies) ? speciesText(savedSpecies) : tagValue(savedSpecies)}`
        : "")
    : null;

  // header of a follow-up step: the first answer, the question, and the way back
  const stepHead = (tone: Tone, label: string, question: string) => (
    <div className="flex flex-col gap-2">
      <div className="flex flex-row items-center justify-between gap-3">
        <span
          className={classNames(
            "rounded-full px-3 py-1 text-sm font-bold",
            TONES[tone],
          )}
        >
          {t(label)}
        </span>
        <button
          type="button"
          onClick={() => setPending(null)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-stone-600 transition-colors hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700"
        >
          {t("← Kembali")}
          <kbd className="rounded-md bg-stone-200 px-1.5 py-0.5 text-xs dark:bg-stone-700 [@media(hover:none)]:hidden">
            Esc
          </kbd>
        </button>
      </div>
      <p className="text-lg">{question}</p>
    </div>
  );
  const grid = "grid w-full grid-cols-1 gap-3 sm:grid-cols-3";

  return (
    <>
      {/* the question and the answer buttons stay pinned to the bottom of the window */}
      <div className="sticky bottom-0 z-[60] -mx-1 flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white/95 p-4 shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.3)] backdrop-blur dark:border-stone-700 dark:bg-stone-800/95">
        {pending === null && (
          <>
            <p className="text-lg">
              {t("Apakah suara di dalam kotak adalah")}{" "}
              <span className="font-bold">{labelNode}</span>?
            </p>
            <div className="grid w-full grid-cols-3 gap-3">
              {ANSWERS.map((a) => (
                <Choice
                  key={a.value}
                  tone={a.tone}
                  hotkey={a.hotkey}
                  selected={answer === a.value}
                  disabled={busy}
                  onClick={() => press(a.hotkey)}
                >
                  {t(a.label)}
                </Choice>
              ))}
            </div>
            {savedText && (
              <p className="flex flex-wrap items-center gap-x-1.5 text-sm text-stone-600 dark:text-stone-300">
                <CheckCircleIcon
                  className="h-5 w-5 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                {t('Jawaban tersimpan: "{a}".', { a: savedText })}{" "}
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  {t("Lanjut dengan Berikutnya")}
                  <kbd className="ml-1 rounded bg-stone-200 px-1 text-xs font-normal dark:bg-stone-700 [@media(hover:none)]:hidden">
                    →
                  </kbd>
                  {t(", atau klik jawaban lain untuk mengubahnya.")}
                </span>
              </p>
            )}
          </>
        )}
        {pending === "tidak yakin" && (
          <>
            {stepHead(
              "ragu",
              "Tidak yakin",
              t("Kenapa? Pilih salah satu atau ketik alasanmu."),
            )}
            <div className={grid}>
              {REASONS.map((r) => (
                <Choice
                  key={r.value}
                  tone="ragu"
                  hotkey={r.hotkey}
                  selected={savedReason === r.value}
                  disabled={busy}
                  onClick={() => submit("tidak yakin", { reason: r.value })}
                >
                  {t(r.label)}
                </Choice>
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
          </>
        )}
        {pending === "tidak" && (
          <>
            {stepHead(
              "tidak",
              "Tidak",
              t("Kalau bukan {s}, apa yang terdengar di dalam kotak?", {
                s: labelText,
              }),
            )}
            <div className={grid}>
              {NOT_SPECIES.map((n) => (
                <Choice
                  key={n.value}
                  tone="tidak"
                  hotkey={n.hotkey}
                  selected={savedSpecies === n.value}
                  disabled={busy}
                  onClick={() => submit("tidak", { trueSpecies: n.value })}
                >
                  {t(n.label)}
                </Choice>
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
              values={(mySpecies.length > 0 ? mySpecies : projectSpecies).slice(
                0,
                8,
              )}
              disabled={busy}
              onPick={(v) => submit("tidak", { trueSpecies: sumatran(v) })}
            />
          </>
        )}
      </div>
      {/* WCS asked for the notes open, not behind a click (10 Dec 2026). */}
      <ClipAnnotationNotes clipAnnotation={data} />
    </>
  );
}

const MINE_FILTERS = [
  { value: null, label: "Semua" },
  { value: "ya", label: "Ya" },
  { value: "tidak", label: "Tidak" },
  { value: "tidak yakin", label: "Tidak yakin" },
] as const;

/* RIMBA: the clips this annotator answered, newest first (their own results).
 * Clicking a row reopens the clip so the answer can be checked or corrected.
 * Only the claimed label and their own answer are shown, nothing about where
 * the clip comes from. */
function MyAnswers({
  projectUuid,
  current,
  onOpen,
}: {
  projectUuid: string;
  current?: string;
  onOpen: (taskUuid: string) => void;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["rimba-mine", projectUuid],
    queryFn: () => api.annotationTasks.mine(projectUuid),
  });
  const [filter, setFilter] = useState<string | null>(null);
  const rows: MyAnswer[] = useMemo(
    () => (data ?? []).filter((r) => filter == null || r.answer === filter),
    [data, filter],
  );
  const count = (v: string | null) =>
    (data ?? []).filter((r) => v == null || r.answer === v).length;
  const when = (d: Date) =>
    d.toLocaleString(locale(), {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    });
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div className="flex flex-row flex-wrap items-center gap-2">
        <h3 className="mr-2 font-semibold">{t("Jawabanku")}</h3>
        {MINE_FILTERS.map((f) => (
          <button
            key={f.label}
            type="button"
            onClick={() => setFilter(f.value)}
            className={classNames(
              "rounded-full border px-3 py-0.5 text-sm",
              filter === f.value
                ? "border-emerald-700 bg-emerald-700 text-white"
                : "border-stone-300 hover:bg-stone-100 dark:border-stone-600 dark:hover:bg-stone-700",
            )}
          >
            {t(f.label)} ({num(count(f.value))})
          </button>
        ))}
        <span className="text-xs text-stone-500 dark:text-stone-400">
          {t("Klik baris untuk membuka lagi klipnya dan memperbaiki jawaban.")}
        </span>
      </div>
      {isLoading ? (
        <p className="text-sm text-stone-500">{t("Memuat…")}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-stone-500">{t("Belum ada jawaban.")}</p>
      ) : (
        <div className="max-h-80 overflow-auto sm:max-h-96">
          {/* phones: one card per answer, nothing squeezed into columns */}
          <ul className="flex flex-col sm:hidden">
            {rows.map((r) => (
              <li key={r.task_uuid}>
                <button
                  type="button"
                  onClick={() => onOpen(r.task_uuid)}
                  className={classNames(
                    "flex w-full flex-col gap-0.5 border-t border-stone-100 px-1 py-2 text-left text-sm dark:border-stone-700",
                    r.task_uuid === current
                      ? "bg-emerald-50 dark:bg-stone-700"
                      : "active:bg-emerald-50",
                  )}
                >
                  <span className="flex flex-wrap items-center gap-x-2 text-xs text-stone-500 dark:text-stone-400">
                    {when(r.answered_on)}
                    <AnswerText answer={r.answer} />
                    <NotesCount n={r.notes} />
                  </span>
                  <span className="break-words">
                    <LabelText label={r.label} />
                  </span>
                  {(r.true_species || r.reason) && (
                    <span className="break-words text-stone-600 dark:text-stone-300">
                      → <Detail r={r} />
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
          {/* wider screens: a table; time, label, answer and notes take only
              the width they need, the details column gets the rest */}
          <table className="hidden w-full text-left text-sm sm:table">
            <thead className="sticky top-0 bg-white text-xs text-stone-500 dark:bg-stone-800 dark:text-stone-400">
              <tr>
                <th className="w-px whitespace-nowrap py-1 pr-4">
                  {t("Waktu (WIB)")}
                </th>
                <th className="w-px whitespace-nowrap py-1 pr-4">
                  {t("Label di kotak")}
                </th>
                <th className="w-px whitespace-nowrap py-1 pr-4">
                  {t("Jawaban")}
                </th>
                <th className="py-1 pr-4">{t("Keterangan")}</th>
                <th className="w-px whitespace-nowrap py-1 text-center">
                  {t("Catatan")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.task_uuid}
                  onClick={() => onOpen(r.task_uuid)}
                  className={classNames(
                    "cursor-pointer border-t border-stone-100 align-top hover:bg-emerald-50 dark:border-stone-700 dark:hover:bg-stone-700",
                    r.task_uuid === current &&
                      "bg-emerald-50 dark:bg-stone-700",
                  )}
                >
                  <td className="whitespace-nowrap py-1.5 pr-4 tabular-nums">
                    {when(r.answered_on)}
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-4">
                    <LabelText label={r.label} />
                  </td>
                  <td className="whitespace-nowrap py-1.5 pr-4">
                    <AnswerText answer={r.answer} />
                  </td>
                  <td className="min-w-[12rem] break-words py-1.5 pr-4">
                    <Detail r={r} />
                  </td>
                  <td className="whitespace-nowrap py-1.5 text-center">
                    <NotesCount n={r.notes} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LabelText({ label }: { label: string[] }) {
  return (
    <>
      {label.map((l, i) => (
        <span key={l}>
          {i > 0 && " / "}
          <SpeciesName value={l} />
        </span>
      ))}
    </>
  );
}

function AnswerText({ answer }: { answer: string | null }) {
  return (
    <span
      className={classNames(
        "font-semibold",
        answer === "ya" && "text-emerald-700 dark:text-emerald-300",
        answer === "tidak" && "text-red-700 dark:text-red-400",
        answer === "tidak yakin" && "text-amber-600",
      )}
    >
      {answer ? tagValue(answer) : "–"}
    </span>
  );
}

function Detail({ r }: { r: MyAnswer }) {
  if (r.true_species) return <SpeciesName value={r.true_species} />;
  if (r.reason) return <>{tagValue(r.reason)}</>;
  return null;
}

function NotesCount({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span
      title={t("{n} catatan", { n })}
      className="inline-flex items-center gap-0.5 text-stone-600 dark:text-stone-300"
    >
      <ChatBubbleLeftEllipsisIcon className="h-4 w-4" aria-hidden="true" />
      <span className="tabular-nums">{n}</span>
    </span>
  );
}

/* RIMBA: how clip notes work, shown under every project's own instructions so
 * annotators know when to save a note and when to flag an issue (the admin sees
 * issues in the project's issue list and in the Report). */
function ListenHelp() {
  const { replay } = useFeatureIntro();
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-bold text-emerald-800 dark:text-emerald-300">
        {t("DENGAR PILIHAN (FILTER)")}
        <button
          type="button"
          onClick={() => replay("dengar-pilihan")}
          className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          {t("Ulangi latihan")}
        </button>
      </p>
      <p>
        {t(
          "• Kalau ada suara lain yang mengganggu sepanjang klip (misalnya dengung serangga), tekan Dengar pilihan (F) lalu seret kotak di sekitar suara yang diduga burung.",
        )}
      </p>
      <p>
        {t(
          "• Bagian di luar kotak digelapkan, dan yang diputar hanya waktu dan frekuensi di dalam kotak. Putar ulang dengan P, hapus dengan Esc. Centang Ulang untuk memutar berulang.",
        )}
      </p>
      <p>
        {t(
          "• Ini hanya alat bantu dengar: kotak pertanyaan tidak berubah. Pemakaiannya ikut tercatat bersama jawaban untuk laporan.",
        )}
      </p>
      <p>
        {t(
          "• Filter tidak bisa memisahkan suara yang frekuensinya sama dengan serangga. Kalau tetap ragu, pilih Tidak yakin.",
        )}
      </p>
    </>
  );
}

function NotesHelp() {
  return (
    <>
      <p className="font-bold text-emerald-800 dark:text-emerald-300">
        {t("CATATAN DAN MASALAH")}
      </p>
      <p>
        {t(
          "• Kolom catatan ada di bawah klip. Tidak wajib; jawaban Ya / Tidak / Tidak yakin tetap yang utama.",
        )}
      </p>
      <p>
        {"• "}
        <span className="font-semibold">{t("Simpan catatan")}</span>
        {t(
          ': keterangan tambahan tentang suara di klip. Contoh: "ada serangga keras di detik 2", "burungnya bunyi dua kali".',
        )}
      </p>
      <p>
        {"• "}
        <span className="font-semibold text-red-700 dark:text-red-400">
          {t("Tandai masalah")}
        </span>
        {t(
          ': ada yang salah dengan klipnya sendiri, misalnya audio tidak bisa diputar, kotak tidak pas dengan suaranya, atau nama spesies yang ditanyakan keliru. Catatan ini diberi label merah "masalah" dan langsung masuk daftar masalah yang dicek admin.',
        )}
      </p>
      <p>
        {t(
          "• Ragu memilih? Simpan catatan saja. Masalah itu untuk hal yang perlu diperbaiki, bukan untuk ragu soal spesiesnya (pakai Tidak yakin).",
        )}
      </p>
    </>
  );
}
