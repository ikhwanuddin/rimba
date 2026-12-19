"use client";

/* RIMBA: home page dashboard. One panel per annotation project: team
 * progress ring, the annotator's own numbers, answers per day over the last two
 * weeks (WIB) and a finish estimate; admins also see the answer mix and each
 * annotator's count. */
import { useQuery } from "@tanstack/react-query";
import { useContext } from "react";

import useAnnotationProjects from "@/app/hooks/api/useAnnotationProjects";

import api from "@/app/api";
import UserContext from "@/app/contexts/user";

import type { Progress } from "@/lib/api/annotation_tasks";
import { locale, localized, num, t } from "@/lib/i18n";
import type { AnnotationProject } from "@/lib/types";

const ANSWERS = [
  { key: "ya", label: "Ya", bar: "bg-emerald-600", dot: "bg-emerald-600" },
  { key: "tidak", label: "Tidak", bar: "bg-stone-400", dot: "bg-stone-400" },
  {
    key: "tidak yakin",
    label: "Tidak yakin",
    bar: "bg-amber-400",
    dot: "bg-amber-400",
  },
];

function Ring({
  pct,
  answered,
  total,
}: {
  pct: number;
  answered: number;
  total: number;
}) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={r}
          strokeWidth="12"
          className="fill-none stroke-emerald-100 dark:stroke-stone-700"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
          className="fill-none stroke-emerald-600 transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-stone-900 dark:text-stone-100">
          {pct}%
        </span>
        <span className="text-center text-[11px] leading-tight text-stone-500 tabular-nums dark:text-stone-400">
          {num(answered)} / {num(total)}
          <br />
          {t("klip")}
        </span>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  accent = false,
}: {
  label: string;
  value: number | string;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={
        "flex flex-col rounded-xl px-4 py-3 " +
        (accent ? "bg-emerald-700 text-white" : "bg-stone-50 dark:bg-stone-900")
      }
    >
      <span
        className={
          "text-xs font-semibold uppercase tracking-wide " +
          (accent ? "text-emerald-100" : "text-stone-500 dark:text-stone-400")
        }
      >
        {label}
      </span>
      <span className="text-2xl font-bold tabular-nums">
        {typeof value === "number" ? num(value) : value}
      </span>
      {note && (
        <span
          className={
            "text-xs " +
            (accent ? "text-emerald-100" : "text-stone-500 dark:text-stone-400")
          }
        >
          {note}
        </span>
      )}
    </div>
  );
}

/* Five steps of one hue, empty -> busiest, light and dark mode each their own. */
const HEAT = [
  "bg-stone-100 dark:bg-stone-700/60",
  "bg-emerald-200 dark:bg-emerald-900",
  "bg-emerald-400 dark:bg-emerald-700",
  "bg-emerald-600 dark:bg-emerald-500",
  "bg-emerald-800 dark:bg-emerald-300",
];

function hourLabel(block: number) {
  return `${String(block * 2).padStart(2, "0")}.00`;
}

function dayLabel(d: string, long = false) {
  return new Date(d + "T00:00:00").toLocaleDateString(
    locale(),
    long
      ? { weekday: "long", day: "numeric", month: "short" }
      : { weekday: "short" },
  );
}

/* RIMBA: admins see when the team works, like a contribution calendar turned
 * on its side: one column per day (last 14, WIB), one row per two hours. */
function HeatMap({ p }: { p: Progress }) {
  const slots = p.by_slot[0]?.length ?? 12;
  const max = Math.max(1, ...p.by_slot.flat());
  const level = (n: number) => (n ? Math.min(4, Math.ceil((4 * n) / max)) : 0);
  const last = p.days.length - 1;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300">
          {t("Klip terjawab per 2 jam (14 hari, WIB)")}
        </h3>
        <span className="flex items-center gap-1 text-xs text-stone-500 dark:text-stone-400">
          {t("sedikit")}
          {HEAT.map((c) => (
            <span key={c} className={`h-2.5 w-2.5 rounded-sm ${c}`} />
          ))}
          {t("banyak")}
        </span>
      </div>
      <div
        className="grid gap-0.5"
        style={{
          gridTemplateColumns: `2.5rem repeat(${p.days.length}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: slots }, (_, j) => (
          <div key={j} className="contents">
            <span className="pr-1 text-right text-[10px] leading-4 text-stone-500 tabular-nums dark:text-stone-400">
              {j % 2 === 0 ? hourLabel(j) : ""}
            </span>
            {p.days.map((d, i) => {
              const n = p.by_slot[i]?.[j] ?? 0;
              return (
                <div
                  key={d}
                  className={`h-4 rounded-sm ${HEAT[level(n)]}`}
                  title={t("{day}, {from}–{to}: {n} klip", {
                    day: dayLabel(d, true),
                    from: hourLabel(j),
                    to: hourLabel(j + 1),
                    n: num(n),
                  })}
                />
              );
            })}
          </div>
        ))}
        <span />
        {p.days.map((d, i) => (
          <span
            key={d}
            className={
              "min-w-0 text-center text-[10px] " +
              (i === last
                ? "flex justify-center whitespace-nowrap font-bold text-emerald-700 dark:text-emerald-300"
                : "text-stone-500 dark:text-stone-400") +
              ((last - i) % 2 === 1 || last - i === 2
                ? " invisible sm:visible"
                : "")
            }
          >
            {i === last ? t("Hari ini") : dayLabel(d)}
          </span>
        ))}
        <span className="pr-1 text-right text-[10px] text-stone-500 dark:text-stone-400">
          {t("total")}
        </span>
        {p.by_day.map((n, i) => (
          <span
            key={p.days[i]}
            className="min-w-0 text-center text-[10px] font-semibold text-stone-600 tabular-nums dark:text-stone-300"
            title={t("{day}: {n} klip", {
              day: dayLabel(p.days[i], true),
              n: num(n),
            })}
          >
            {n ? num(n) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

function Activity({ p, isAdmin }: { p: Progress; isAdmin: boolean }) {
  // admins see the hour-by-day heat map; annotators keep their bar chart
  if (isAdmin && p.by_slot.length === p.days.length) return <HeatMap p={p} />;
  const max = Math.max(1, ...p.by_day);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300">
          {t("Klip terjawab per hari (14 hari, WIB)")}
        </h3>
        <span className="flex items-center gap-3 text-xs text-stone-500 dark:text-stone-400">
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-700 dark:bg-emerald-400" />{" "}
            {isAdmin ? t("kamu") : t("jawabanmu")}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 dark:bg-emerald-700/60" />{" "}
            {t("tim")}
          </span>
        </span>
      </div>
      <div className="flex h-28 items-end gap-1.5">
        {p.by_day.map((n, i) => (
          <div
            key={p.days[i]}
            className="group relative flex h-full flex-1 flex-col justify-end"
            title={t("{day}: {n} klip (kamu {mine})", {
              day: p.days[i],
              n,
              mine: p.my_by_day[i],
            })}
          >
            <div
              className="flex w-full flex-col justify-end overflow-hidden rounded-t-md bg-emerald-200 dark:bg-emerald-700/60"
              style={{ height: `${(100 * n) / max}%`, minHeight: n ? 4 : 0 }}
            >
              <div
                className="w-full bg-emerald-700 dark:bg-emerald-400"
                style={{ height: n ? `${(100 * p.my_by_day[i]) / n}%` : 0 }}
              />
            </div>
            {n > 0 && (
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-stone-500 opacity-0 group-hover:opacity-100 dark:text-stone-400">
                {num(n)}
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="flex gap-1.5">
        {p.days.map((d, i) => (
          <span
            key={d}
            className={
              "min-w-0 flex-1 text-center text-[10px] " +
              // "Hari ini" is centred under its column like the day names; on a
              // phone it is wider than the column and spills over both sides
              (i === p.days.length - 1
                ? "flex justify-center whitespace-nowrap font-bold text-emerald-700 dark:text-emerald-300"
                : "text-stone-500 dark:text-stone-400") +
              // on a phone only every other day is labelled, and the day just
              // before "Hari ini" is skipped too because that label is wider
              ((p.days.length - 1 - i) % 2 === 1 || p.days.length - 1 - i === 2
                ? " invisible sm:visible"
                : "")
            }
          >
            {i === p.days.length - 1
              ? t("Hari ini")
              : new Date(d + "T00:00:00").toLocaleDateString(locale(), {
                  weekday: "short",
                })}
          </span>
        ))}
      </div>
    </div>
  );
}

function AnswerMix({
  answers,
  title,
}: {
  answers: Record<string, number>;
  title: string;
}) {
  const sum = ANSWERS.reduce((a, x) => a + (answers[x.key] ?? 0), 0);
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300">
        {title}
      </h3>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-700">
        {sum > 0 &&
          ANSWERS.map((x) => (
            <div
              key={x.key}
              className={x.bar}
              style={{ width: `${(100 * (answers[x.key] ?? 0)) / sum}%` }}
            />
          ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600 dark:text-stone-400">
        {ANSWERS.map((x) => (
          <span key={x.key} className="flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-full ${x.dot}`} />
            {t(x.label)}{" "}
            <b className="text-stone-900 dark:text-stone-100">
              {num(answers[x.key] ?? 0)}
            </b>
          </span>
        ))}
      </div>
    </div>
  );
}

function Annotators({
  byUser,
  names,
  me,
}: {
  byUser: Record<string, number>;
  names: Record<string, string>;
  me?: string;
}) {
  const rows = Object.entries(byUser).sort(([a], [b]) => a.localeCompare(b));
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300">
        {t("Per anotator")}
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {t("Belum ada jawaban.")}
        </p>
      ) : (
        rows.map(([u, n]) => (
          <div key={u} className="flex flex-col gap-1 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <span
                className={
                  "min-w-0 break-words " +
                  (u === me
                    ? "font-bold text-emerald-700 dark:text-emerald-300"
                    : "font-medium")
                }
                title={u}
              >
                {names[u] ?? u}
                {u === me && (
                  <span className="ml-2 whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200">
                    {t("kamu")}
                  </span>
                )}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {num(n)}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-stone-100 dark:bg-stone-700">
              <div
                className="h-2.5 rounded-full bg-emerald-600"
                style={{ width: `${(100 * n) / max}%` }}
              />
            </div>
          </div>
        ))
      )}
    </div>
  );
}

function finishNote(p: Progress) {
  if (p.remaining === 0) return t("semua klip sudah terjawab");
  const week = p.by_day.slice(-7).reduce((a, b) => a + b, 0);
  if (week === 0) return t("belum ada jawaban 7 hari terakhir");
  const days = Math.ceil(p.remaining / (week / 7));
  return t("± {n} hari lagi pada laju 7 hari terakhir", { n: days });
}

function ProjectPanel({
  project,
  isAdmin,
  me,
}: {
  project: AnnotationProject;
  isAdmin: boolean;
  me?: string;
}) {
  const { data: p } = useQuery({
    // eslint-disable-next-line @tanstack/query/exhaustive-deps
    queryKey: ["annotation_project_progress", project.uuid],
    queryFn: () => api.annotationTasks.progress(project),
  });
  const answered = p ? p.total - p.remaining : 0;
  const pct = p && p.total ? Math.round((100 * answered) / p.total) : 0;
  const href = isAdmin
    ? `/annotation_projects/detail/?annotation_project_uuid=${project.uuid}`
    : `/annotation_projects/detail/annotation/?annotation_project_uuid=${project.uuid}`;
  const unsure = p
    ? ((isAdmin ? p.answers : p.my_answers)["tidak yakin"] ?? 0)
    : 0;
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">
            {localized(project.name)}
          </h2>
          <p className="text-stone-600 dark:text-stone-400">
            {localized(project.description)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <a
              href={`/annotation_projects/detail/report/?annotation_project_uuid=${project.uuid}`}
              className="rounded-lg border border-emerald-700 px-5 py-3 font-bold text-emerald-800 shadow-sm hover:bg-emerald-50 dark:border-emerald-400 dark:text-emerald-200 dark:hover:bg-emerald-900/40"
            >
              {t("Laporan →")}
            </a>
          )}
          <a
            href={href}
            className="rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white shadow-sm hover:bg-emerald-800"
          >
            {isAdmin
              ? t("Buka proyek →")
              : p && p.done_by_me > 0
                ? t("Lanjutkan anotasi →")
                : t("Mulai anotasi →")}
          </a>
        </div>
      </div>
      {p && (
        <>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="flex flex-col items-center gap-1">
              <Ring pct={pct} answered={answered} total={p.total} />
              <span className="text-xs text-stone-500 dark:text-stone-400">
                {t("progres tim")}
              </span>
            </div>
            <div className="grid w-full flex-1 grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat
                accent
                label={isAdmin ? t("Jawaban tim") : t("Jawabanmu")}
                value={isAdmin ? answered : p.done_by_me}
                note={
                  isAdmin
                    ? t("dari {n} klip", { n: p.total })
                    : t("dari {n} jawaban tim", { n: answered })
                }
              />
              <Stat
                label={t("Hari ini")}
                value={isAdmin ? p.today_total : p.today_by_me}
                note={
                  isAdmin
                    ? t("seluruh tim")
                    : t("tim: {n}", { n: p.today_total })
                }
              />
              <Stat
                label={t("Sisa klip")}
                value={p.remaining}
                note={finishNote(p)}
              />
              <Stat
                label={t("Perlu didiskusikan")}
                value={unsure}
                note={
                  isAdmin
                    ? t("jawaban tidak yakin")
                    : t("jawabanmu tidak yakin")
                }
              />
            </div>
          </div>
          <Activity p={p} isAdmin={isAdmin} />
          {/* RIMBA: everyone sees how far each annotator is (counts only);
              annotators see the mix of their own answers, admins the team's */}
          <div className="grid gap-6 border-t border-stone-100 pt-5 md:grid-cols-2 dark:border-stone-700">
            <div className="flex flex-col gap-2">
              <AnswerMix
                answers={isAdmin ? p.answers : p.my_answers}
                title={
                  isAdmin ? t("Komposisi jawaban") : t("Komposisi jawabanmu")
                }
              />
              {!isAdmin && p.done_by_me > 0 && (
                <a
                  href={`/annotation_projects/detail/annotation/?annotation_project_uuid=${project.uuid}&mine=1`}
                  className="w-fit text-sm text-emerald-700 underline dark:text-emerald-300"
                >
                  {t("Lihat dan perbaiki jawabanku →")}
                </a>
              )}
            </div>
            <Annotators byUser={p.by_user} names={p.names} me={me} />
          </div>
        </>
      )}
    </section>
  );
}

export default function Page() {
  const user = useContext(UserContext);
  const isAdmin = user?.is_superuser === true;
  const { items, isLoading } = useAnnotationProjects({ pageSize: 100 });
  const today = new Date().toLocaleDateString(locale(), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
          {today}
        </p>
        <h1 className="text-3xl font-bold text-stone-900 dark:text-stone-100">
          {t("Halo, ")}
          {user?.name || user?.username}
        </h1>
      </div>
      {isLoading ? (
        <p className="text-stone-500 dark:text-stone-400">
          {t("Memuat proyek…")}
        </p>
      ) : items.length === 0 ? (
        <p className="text-stone-500 dark:text-stone-400">
          {t("Belum ada proyek anotasi.")}
        </p>
      ) : (
        items.map((project) => (
          <ProjectPanel
            key={project.uuid}
            project={project}
            isAdmin={isAdmin}
            me={user?.username}
          />
        ))
      )}
    </div>
  );
}
