"use client";

/* RIMBA: admin report of a validation project. Strata progress (species ×
 * method × 0.05 score class, Tseng et al. 2025), answers and precision per
 * species × method with the Petry et al. 2026 "unsure > 15%" flag, what was
 * heard after "No", notes (bug reports) and "Not sure" reasons, and each
 * annotator's pace. Method and score are blind clip features: only admins get
 * them from the API. */
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { type ReactNode, useContext, useEffect } from "react";

import useIsAdmin from "@/app/hooks/useIsAdmin";

import api from "@/app/api";
import AnnotationProjectContext from "@/app/contexts/annotationProject";

import type { Report } from "@/lib/api/annotation_tasks";
import { locale, num, t, tagValue } from "@/lib/i18n";

type Group = { species: string; metode: string };

const fmtPct = (x: number | null) =>
  x == null ? "–" : `${Math.round(100 * x)}%`;

function when(iso: string | null) {
  if (!iso) return "–";
  return (
    new Date(iso).toLocaleString(locale(), {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <div>
        <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">
          {title}
        </h2>
        {note && (
          <p className="text-sm text-stone-500 dark:text-stone-400">{note}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function Stat({
  label,
  value,
  note,
}: {
  label: string;
  value: ReactNode;
  note?: string;
}) {
  return (
    <div className="flex flex-col rounded-xl bg-stone-50 p-3 dark:bg-stone-900/40">
      <span className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
        {label}
      </span>
      <span className="text-2xl font-bold text-stone-900 dark:text-stone-100">
        {value}
      </span>
      {note && (
        <span className="text-xs text-stone-500 dark:text-stone-400">
          {note}
        </span>
      )}
    </div>
  );
}

const th =
  "px-2 py-1.5 text-left text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400";
const td = "px-2 py-1.5 text-sm text-stone-800 dark:text-stone-200";

function GroupName({ g }: { g: Group }) {
  return (
    <>
      <span className="font-medium">{g.species}</span>{" "}
      <span
        className={
          "rounded px-1.5 py-0.5 text-xs font-semibold " +
          (g.metode === "beam"
            ? "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200"
            : g.metode === "mono"
              ? "bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200"
              : "bg-stone-100 text-stone-600 dark:bg-stone-700 dark:text-stone-300")
        }
      >
        {g.metode === "?" ? t("tanpa strata") : g.metode}
      </span>
    </>
  );
}

function Strata({ r }: { r: Report }) {
  if (!r.has_strata) {
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t(
          "Klip di proyek ini belum membawa data strata (metode dan skor BirdNET), jadi tabel ini kosong.",
        )}
      </p>
    );
  }
  const groups: Group[] = [];
  const cell = new Map<string, { total: number; answered: number }>();
  for (const s of r.strata) {
    const k = `${s.species}|${s.metode}`;
    if (!groups.some((g) => `${g.species}|${g.metode}` === k))
      groups.push({ species: s.species, metode: s.metode });
    cell.set(`${k}|${s.kelas.toFixed(2)}`, s);
  }
  groups.sort((a, b) =>
    a.species === b.species
      ? a.metode.localeCompare(b.metode)
      : a.species.localeCompare(b.species),
  );
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0.5">
        <thead>
          <tr>
            <th className={th}>{t("Spesies · metode")}</th>
            {r.classes.map((k) => (
              <th key={k} className={th + " text-center"}>
                {k.toFixed(2).slice(1)}
              </th>
            ))}
            <th className={th + " text-right"}>{t("Total")}</th>
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => {
            const k = `${g.species}|${g.metode}`;
            let tot = 0,
              ans = 0;
            return (
              <tr key={k}>
                <td className={td + " whitespace-nowrap"}>
                  <GroupName g={g} />
                </td>
                {r.classes.map((c) => {
                  const s = cell.get(`${k}|${c.toFixed(2)}`);
                  if (!s)
                    return (
                      <td
                        key={c}
                        className="rounded bg-stone-50 text-center text-xs text-stone-300 dark:bg-stone-900/30 dark:text-stone-600"
                      >
                        –
                      </td>
                    );
                  tot += s.total;
                  ans += s.answered;
                  const done = s.answered >= s.total;
                  const short = s.total < r.per_class;
                  return (
                    <td
                      key={c}
                      title={
                        t("{a} dari {n} klip terjawab di kelas {k}", {
                          a: s.answered,
                          n: s.total,
                          k: c.toFixed(2),
                        }) +
                        (short
                          ? " " +
                            t("(kelas ini kurang dari {m} klaim)", {
                              m: r.per_class,
                            })
                          : "")
                      }
                      className={
                        "rounded px-1 py-1 text-center text-xs font-semibold " +
                        (done
                          ? "bg-emerald-600 text-white"
                          : s.answered > 0
                            ? "bg-amber-200 text-amber-900 dark:bg-amber-700/60 dark:text-amber-100"
                            : "bg-stone-200 text-stone-700 dark:bg-stone-700 dark:text-stone-200") +
                        (short ? " underline decoration-dotted" : "")
                      }
                    >
                      {num(s.answered)}/{num(s.total)}
                    </td>
                  );
                })}
                <td className={td + " text-right font-semibold"}>
                  {num(ans)}/{num(tot)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 flex flex-wrap gap-4 text-xs text-stone-500 dark:text-stone-400">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-600" /> {t("selesai")}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-amber-200" /> {t("sebagian")}
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-stone-200" />{" "}
          {t("belum ada jawaban")}
        </span>
        <span>
          {t(
            "garis titik-titik = kelas dengan klaim kurang dari {m} (diambil semua)",
            {
              m: r.per_class,
            },
          )}
        </span>
      </p>
    </div>
  );
}

function Summary({ r }: { r: Report }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-stone-200 dark:border-stone-700">
            <th className={th}>{t("Spesies · metode")}</th>
            <th className={th + " text-right"}>{t("Terjawab")}</th>
            <th className={th + " text-right"}>{t("Ya")}</th>
            <th className={th + " text-right"}>{t("Tidak")}</th>
            <th className={th + " text-right"}>{t("Tidak yakin")}</th>
            <th className={th + " text-right"}>{t("% tidak yakin")}</th>
            <th className={th + " text-right"}>{t("Presisi")}</th>
            <th
              className={th + " text-right"}
              title={t(
                "Jawaban yang diberikan sesudah mendengar pilihan berfilter (Dengar pilihan)",
              )}
            >
              {t("Pakai filter")}
            </th>
          </tr>
        </thead>
        <tbody>
          {r.summary.map((s) => (
            <tr
              key={`${s.species}|${s.metode}`}
              className="border-b border-stone-100 dark:border-stone-700/60"
            >
              <td className={td}>
                <GroupName g={s} />
              </td>
              <td className={td + " text-right"}>
                {num(s.answered)}/{num(s.total)}
              </td>
              <td className={td + " text-right"}>{num(s.ya)}</td>
              <td className={td + " text-right"}>{num(s.tidak)}</td>
              <td className={td + " text-right"}>{num(s.tidak_yakin)}</td>
              <td
                className={
                  td +
                  " text-right " +
                  (s.unsure_flag
                    ? "font-bold text-red-700 dark:text-red-400"
                    : "")
                }
                title={
                  s.unsure_flag
                    ? t(
                        "Di atas {p}%: spesies ini dikeluarkan menurut aturan Petry et al. 2026",
                        {
                          p: Math.round(100 * r.unsure_limit),
                        },
                      )
                    : undefined
                }
              >
                {fmtPct(s.unsure_pct)}
                {s.unsure_flag ? " ⚠" : ""}
              </td>
              <td className={td + " text-right font-semibold"}>
                {fmtPct(s.precision)}
              </td>
              <td className={td + " text-right"}>{num(s.filtered)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FIXED = ["tidak tahu", "bukan burung", "tidak ada suara"];

function Heard({ r }: { r: Report }) {
  const rows = r.heard.filter((h) => h.tidak > 0);
  if (rows.length === 0)
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t("Belum ada jawaban Tidak.")}
      </p>
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-stone-200 dark:border-stone-700">
            <th className={th}>{t("Spesies · metode")}</th>
            <th className={th + " text-right"}>{t("Tidak")}</th>
            <th className={th}>{t("Spesies lain yang terdengar")}</th>
            {FIXED.map((f) => (
              <th key={f} className={th + " text-right"}>
                {tagValue(f)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((h) => (
            <tr
              key={`${h.species}|${h.metode}`}
              className="border-b border-stone-100 dark:border-stone-700/60"
            >
              <td className={td}>
                <GroupName g={h} />
              </td>
              <td className={td + " text-right font-semibold"}>
                {num(h.tidak)}
              </td>
              <td className={td}>
                {h.other.length === 0
                  ? "–"
                  : h.other
                      .map(([name, n]) => `${name} (${num(n)})`)
                      .join(", ")}
              </td>
              {FIXED.map((f) => (
                <td key={f} className={td + " text-right"}>
                  {num(h.fixed[f] ?? 0)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TaskLink({ project, task }: { project: string; task: string }) {
  return (
    <a
      className="text-emerald-700 underline hover:text-emerald-900 dark:text-emerald-300"
      href={`/annotation_projects/detail/annotation/?annotation_project_uuid=${project}&annotation_task_uuid=${task}`}
    >
      {t("buka klip")}
    </a>
  );
}

function Notes({ r, project }: { r: Report; project: string }) {
  // RIMBA: notes flagged as an issue come first and carry a red label, so the
  // admin sees what needs fixing before the plain notes.
  const issues = r.notes.filter((n) => n.is_issue).length;
  const notes = [...r.notes].sort(
    (a, b) => Number(b.is_issue) - Number(a.is_issue),
  );
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-2">
        <h3 className="flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-700 dark:text-stone-300">
          {t("Catatan anotator ({n})", { n: r.notes.length })}
          {issues > 0 && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300">
              {t("{n} masalah", { n: issues })}
            </span>
          )}
        </h3>
        {r.notes.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {t("Belum ada catatan.")}
          </p>
        ) : (
          <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
            {notes.map((n, i) => (
              <li
                key={i}
                className={
                  n.is_issue
                    ? "rounded-lg border border-red-200 bg-red-50/60 p-2 text-sm dark:border-red-900 dark:bg-red-950/30"
                    : "rounded-lg border border-stone-200 p-2 text-sm dark:border-stone-700"
                }
              >
                {n.is_issue && (
                  <span className="mb-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300">
                    {t("masalah")}
                  </span>
                )}
                <p className="whitespace-pre-wrap text-stone-900 dark:text-stone-100">
                  {n.message}
                </p>
                <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                  {n.annotator} · {when(n.waktu)} · {n.species} ·{" "}
                  <TaskLink project={project} task={n.task_uuid} />
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-stone-700 dark:text-stone-300">
          {t("Alasan Tidak yakin ({n})", { n: r.reasons.length })}
        </h3>
        {r.reason_counts.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {r.reason_counts.map(([reason, n]) => (
              <span
                key={reason ?? "-"}
                className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-800/50 dark:text-amber-100"
              >
                {reason ? tagValue(reason) : "–"} · {num(n)}
              </span>
            ))}
          </div>
        )}
        {r.reasons.length === 0 ? (
          <p className="text-sm text-stone-500 dark:text-stone-400">
            {t("Belum ada jawaban Tidak yakin.")}
          </p>
        ) : (
          <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto text-sm">
            {r.reasons.map((x) => (
              <li
                key={x.task_uuid}
                className="text-stone-700 dark:text-stone-300"
              >
                <b>{x.alasan ? tagValue(x.alasan) : "–"}</b> ·{" "}
                <GroupName g={x} /> ·{" "}
                <span className="text-xs text-stone-500">
                  {x.annotator} · {when(x.waktu)}
                </span>{" "}
                · <TaskLink project={project} task={x.task_uuid} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Annotators({ r }: { r: Report }) {
  if (r.annotators.length === 0)
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t("Belum ada jawaban.")}
      </p>
    );
  return (
    <table className="w-full">
      <thead>
        <tr className="border-b border-stone-200 dark:border-stone-700">
          <th className={th}>{t("Anotator")}</th>
          <th className={th + " text-right"}>{t("Jawaban")}</th>
          <th className={th + " text-right"}>{t("Hari ini")}</th>
          <th className={th + " text-right"}>{t("% tidak yakin")}</th>
          <th className={th + " text-right"}>{t("Median detik per klip")}</th>
          <th className={th + " text-right"}>{t("Pakai filter")}</th>
        </tr>
      </thead>
      <tbody>
        {r.annotators.map((a) => (
          <tr
            key={a.annotator}
            className="border-b border-stone-100 dark:border-stone-700/60"
          >
            <td className={td + " font-medium"}>{a.annotator}</td>
            <td className={td + " text-right"}>{num(a.answers)}</td>
            <td className={td + " text-right"}>{num(a.today)}</td>
            <td className={td + " text-right"}>{fmtPct(a.unsure_pct)}</td>
            <td
              className={td + " text-right"}
              title={t("dari {n} klip yang waktunya terukur", { n: a.timed })}
            >
              {a.median_seconds == null ? "–" : Math.round(a.median_seconds)}
            </td>
            <td className={td + " text-right"}>{num(a.filtered)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* "3 jam lalu" / "3 hours ago" in the interface language. */
function ago(iso: string, now: number) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  if (s < 60) return t("baru saja");
  if (s < 3600) return rtf.format(-Math.floor(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
  return rtf.format(-Math.floor(s / 86400), "day");
}

function Accounts({ r, now }: { r: Report; now: number }) {
  if (r.accounts.length === 0)
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t("Belum ada akun anotator.")}
      </p>
    );
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {r.accounts.map((a) => {
        const age =
          a.last_seen == null ? null : now - new Date(a.last_seen).getTime();
        const dot =
          age == null
            ? "bg-stone-300 dark:bg-stone-600"
            : age < 15 * 60_000
              ? "bg-emerald-500 ring-4 ring-emerald-500/20"
              : age < 24 * 3600_000
                ? "bg-amber-400"
                : "bg-stone-400 dark:bg-stone-500";
        return (
          <li
            key={a.username}
            className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-stone-700 dark:bg-stone-900/40"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
              <span className="truncate font-semibold text-stone-900 dark:text-stone-100">
                {a.name || a.username}
              </span>
              <span className="truncate text-xs text-stone-500 dark:text-stone-400">
                @{a.username}
              </span>
              {!a.active && (
                <span className="ml-auto rounded-full bg-stone-200 px-2 py-0.5 text-xs text-stone-600 dark:bg-stone-700 dark:text-stone-300">
                  {t("nonaktif")}
                </span>
              )}
            </div>
            {a.last_seen == null ? (
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {t("Belum pernah masuk")}
              </p>
            ) : (
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
                <dt className="text-stone-500 dark:text-stone-400">
                  {t("Aktif terakhir")}
                </dt>
                <dd
                  className="font-medium text-stone-900 dark:text-stone-100"
                  title={when(a.last_seen)}
                >
                  {ago(a.last_seen, now)}
                </dd>
                <dt className="text-stone-500 dark:text-stone-400">
                  {t("Masuk terakhir")}
                </dt>
                <dd className="text-stone-700 dark:text-stone-300">
                  {when(a.last_login)}
                </dd>
              </dl>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function Page() {
  const project = useContext(AnnotationProjectContext);
  const isAdmin = useIsAdmin();
  const router = useRouter();

  useEffect(() => {
    if (!isAdmin) {
      router.replace(
        `/annotation_projects/detail/annotation/?annotation_project_uuid=${project.uuid}`,
      );
    }
  }, [isAdmin, router, project.uuid]);

  const {
    data: r,
    isLoading,
    isError,
    dataUpdatedAt,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["annotation_project_report", project.uuid],
    queryFn: () => api.annotationTasks.report(project.uuid),
    enabled: isAdmin,
    refetchInterval: 60_000,
  });

  if (!isAdmin) return null;
  if (isLoading)
    return <p className="text-stone-500">{t("Memuat laporan…")}</p>;
  if (isError || !r)
    return <p className="text-red-700">{t("Laporan gagal dimuat.")}</p>;

  const pct = r.total ? Math.round((100 * r.answered) / r.total) : 0;
  const filtered = Object.values(r.filtered).reduce((a, b) => a + b, 0);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {t("Diperbarui {t}, otomatis tiap menit.", {
            t: new Date(dataUpdatedAt).toLocaleTimeString(locale(), {
              hour: "2-digit",
              minute: "2-digit",
            }),
          })}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-semibold text-stone-700 hover:bg-stone-50 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            {isFetching ? t("Memuat…") : t("Muat ulang")}
          </button>
          <a
            href={api.annotationTasks.reportCsvUrl(project.uuid)}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            {t("Unduh CSV")}
          </a>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label={t("Terjawab")}
          value={`${num(r.answered)}/${num(r.total)}`}
          note={`${pct}%`}
        />
        <Stat label={t("Ya")} value={num(r.answers["ya"] ?? 0)} />
        <Stat label={t("Tidak")} value={num(r.answers["tidak"] ?? 0)} />
        <Stat
          label={t("Tidak yakin")}
          value={num(r.answers["tidak yakin"] ?? 0)}
        />
        <Stat
          label={t("Catatan")}
          value={num(r.notes.length)}
          note={t("laporan bug ada di sini")}
        />
        <Stat
          label={t("Pakai filter")}
          value={num(filtered)}
          note={t("Ya {ya} · Tidak {tidak} · Tidak yakin {ragu}", {
            ya: r.filtered["ya"] ?? 0,
            tidak: r.filtered["tidak"] ?? 0,
            ragu: r.filtered["tidak yakin"] ?? 0,
          })}
        />
      </div>

      <Section
        title={t("Progres per strata")}
        note={t(
          "Spesies × metode × kelas skor BirdNET 0,05 (desain Tseng et al. 2025: {m} klip per kelas). Angka = terjawab/jumlah klip.",
          { m: r.per_class },
        )}
      >
        <Strata r={r} />
      </Section>

      <Section
        title={t("Jawaban dan presisi")}
        note={t(
          "Presisi = Ya ÷ (Ya + Tidak); Tidak yakin tidak dihitung. Tanda ⚠ = Tidak yakin di atas {p}% (aturan Petry et al. 2026).",
          { p: Math.round(100 * r.unsure_limit) },
        )}
      >
        <Summary r={r} />
      </Section>

      <Section
        title={t("Sesudah Tidak: apa yang terdengar")}
        note={t(
          "Memisahkan BirdNET yang tertukar dengan spesies lain dari BirdNET yang terpicu bunyi bukan burung.",
        )}
      >
        <Heard r={r} />
      </Section>

      <Section title={t("Catatan dan alasan Tidak yakin")}>
        <Notes r={r} project={project.uuid} />
      </Section>

      <Section
        title={t("Per anotator")}
        note={t(
          "Detik per klip = dari klip dibuka sampai dijawab (lebih dari 30 menit tidak dihitung).",
        )}
      >
        <Annotators r={r} />
      </Section>

      <Section
        title={t("Akses akun")}
        note={t(
          "Semua akun anotator, termasuk yang belum menjawab. Aktif terakhir = permintaan terakhir saat masuk (diperbarui paling sering tiap 5 menit); titik hijau = aktif 15 menit terakhir.",
        )}
      >
        <Accounts r={r} now={dataUpdatedAt || Date.now()} />
      </Section>
    </div>
  );
}
