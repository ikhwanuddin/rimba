/* RIMBA: precision against BirdNET score, mono and beam side by side, one
 * small chart per species (admin report). Dots = share of correct answers in
 * each 0.05 score class (season sample 2a only); line = logistic regression on
 * the logit of the score (Wood & Kahl 2024); under each chart the score at
 * which the fitted probability of a correct detection reaches the chosen
 * target. "Not sure" answers count as wrong or are left out, as the report's
 * switch says. */
import { useMemo } from "react";

import ChartDownload, {
  slug,
} from "@/app/components/annotation_projects/ChartDownload";

import { locale, num, t, tagValue } from "@/lib/i18n";
import {
  type LogitFit,
  MIN_FIT,
  type NoFit,
  fitLogit,
  predict,
  scoreFor,
  trend,
  wilson,
} from "@/lib/utils/stats";

export type UnsureMode = "salah" | "buang";
/* species, method, BirdNET score, score class, answer, other method's score
 * in the same 3 s window (0 = no claim, null = not imported) */
export type Point = [
  string,
  string,
  number | null,
  number | null,
  string | null,
  (number | null)?,
];

const METHODS = ["mono", "beam"] as const;
type Method = (typeof METHODS)[number];

/* identity colours of the report (mono violet, beam sky), stepped for each
 * mode and checked for colour-vision separation; markers differ in shape too */
const STROKE: Record<Method, string> = {
  mono: "stroke-violet-600 dark:stroke-violet-500",
  beam: "stroke-sky-600 dark:stroke-sky-500",
};
const FILL: Record<Method, string> = {
  mono: "fill-violet-600 dark:fill-violet-500",
  beam: "fill-sky-600 dark:fill-sky-500",
};
const BG: Record<Method, string> = {
  mono: "bg-violet-600 dark:bg-violet-500",
  beam: "bg-sky-600 dark:bg-sky-500",
};

const pct = (x: number) => `${Math.round(100 * x)}%`;
const score2 = (x: number) =>
  x.toLocaleString(locale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

type Cls = { kelas: number; n: number; k: number };
type Series = {
  method: Method;
  n: number;
  classes: Cls[];
  fit: LogitFit | NoFit;
  lo: number;
  hi: number;
};

function series(points: Point[], method: Method, mode: UnsureMode): Series {
  const scores: number[] = [];
  const ok: boolean[] = [];
  const by = new Map<number, Cls>();
  for (const [, m, skor, kelas, jawaban] of points) {
    if (m !== method || skor == null || jawaban == null) continue;
    if (mode === "buang" && jawaban === "tidak yakin") continue;
    const correct = jawaban === "ya";
    scores.push(skor);
    ok.push(correct);
    if (kelas != null) {
      const c = by.get(kelas) ?? { kelas, n: 0, k: 0 };
      c.n += 1;
      c.k += correct ? 1 : 0;
      by.set(kelas, c);
    }
  }
  return {
    method,
    n: scores.length,
    classes: Array.from(by.values()).sort((a, b) => a.kelas - b.kelas),
    fit: fitLogit(scores, ok),
    lo: scores.length ? Math.min(...scores) : 0,
    hi: scores.length ? Math.max(...scores) : 0,
  };
}

// chart geometry (SVG units)
const W = 300,
  H = 170,
  L = 30,
  R = 8,
  T = 8,
  B = 22;
const X0 = 0.1,
  X1 = 1;
const sx = (s: number) => L + ((s - X0) / (X1 - X0)) * (W - L - R);
const sy = (p: number) => T + (1 - p) * (H - T - B);
/* fitted lines are drawn over the scored range, up to the middle of the top
 * class like the dots: on the logit scale a score of 0.99 is far from 0.95, so
 * drawing to the very top score made the line end in a steep hook */
const lineLo = (s: { lo: number }) => Math.max(X0, s.lo);
const lineHi = (s: { hi: number }) => Math.min(0.975, s.hi);

function Chart({ all, target }: { all: Series[]; target: number }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
      {[0, 0.5, 1].map((p) => (
        <g key={p}>
          <line
            x1={L}
            x2={W - R}
            y1={sy(p)}
            y2={sy(p)}
            className="stroke-stone-200 dark:stroke-stone-700"
            strokeWidth={1}
          />
          <text
            x={L - 4}
            y={sy(p) + 3}
            textAnchor="end"
            className="fill-stone-500 text-[9px] dark:fill-stone-400"
          >
            {pct(p)}
          </text>
        </g>
      ))}
      <line
        x1={L}
        x2={W - R}
        y1={sy(target)}
        y2={sy(target)}
        className="stroke-stone-400 dark:stroke-stone-500"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {[0.1, 0.25, 0.5, 0.75, 1].map((s) => (
        <text
          key={s}
          x={sx(s)}
          y={H - 6}
          textAnchor={s === 1 ? "end" : "middle"}
          className="fill-stone-500 text-[9px] dark:fill-stone-400"
        >
          {score2(s)}
        </text>
      ))}
      {all.map((s) =>
        typeof s.fit === "string" ? null : (
          <polyline
            key={s.method}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            className={STROKE[s.method]}
            points={Array.from({ length: 41 }, (_, i) => {
              const v = lineLo(s) + ((lineHi(s) - lineLo(s)) * i) / 40;
              return `${sx(v).toFixed(1)},${sy(predict(s.fit as LogitFit, v)).toFixed(1)}`;
            }).join(" ")}
          />
        ),
      )}
      {all.map((s) =>
        s.classes.map((c) => {
          const mid = c.kelas + 0.025;
          const p = c.k / c.n;
          const ci = wilson(c.k, c.n);
          const x = sx(mid),
            y = sy(p);
          return (
            <g key={`${s.method}${c.kelas}`}>
              {s.method === "mono" ? (
                <circle
                  cx={x}
                  cy={y}
                  r={3.5}
                  className={`${FILL.mono} stroke-white dark:stroke-stone-800`}
                  strokeWidth={1.5}
                />
              ) : (
                <rect
                  x={x - 3.5}
                  y={y - 3.5}
                  width={7}
                  height={7}
                  rx={1}
                  className={`${FILL.beam} stroke-white dark:stroke-stone-800`}
                  strokeWidth={1.5}
                />
              )}
              <circle cx={x} cy={y} r={8} fill="transparent">
                <title>
                  {t(
                    "{m} · skor {a}–{b}: {k} dari {n} benar ({p}, 95% CI {lo}–{hi})",
                    {
                      m: s.method,
                      a: score2(c.kelas),
                      b: score2(c.kelas + 0.05),
                      k: c.k,
                      n: c.n,
                      p: pct(p),
                      lo: ci ? pct(ci[0]) : "–",
                      hi: ci ? pct(ci[1]) : "–",
                    },
                  )}
                </title>
              </circle>
            </g>
          );
        }),
      )}
    </svg>
  );
}

function Threshold({
  s,
  target,
  out,
  limit,
}: {
  s: Series;
  target: number;
  out?: number;
  limit: number;
}) {
  let text: string;
  if (out != null) {
    text = excludedText(out, limit);
  } else if (typeof s.fit === "string") {
    text = {
      sedikit: t("belum cukup jawaban ({n} dari minimal {m})", {
        n: s.n,
        m: MIN_FIT,
      }),
      seragam: t("semua jawaban sama, belum bisa dibuat kurva"),
      terpisah: t("jawaban terpisah sempurna oleh skor, kurva tidak stabil"),
    }[s.fit];
  } else {
    const v = scoreFor(s.fit, target);
    text =
      v === "naik"
        ? t("peluang benar tidak naik dengan skor")
        : v < 0.1
          ? t("sudah ≥ {p} di semua skor", { p: pct(target) })
          : v > 0.9999
            ? t("tidak tercapai")
            : t("skor ≥ {s}", { s: score2(v) }) +
              (v > s.hi
                ? " " +
                  t("(di luar skor yang dijawab, maks {s})", {
                    s: score2(s.hi),
                  })
                : "");
  }
  return (
    <li className="flex items-baseline gap-1.5">
      <span
        className={`inline-block h-2 w-2 shrink-0 ${s.method === "mono" ? "rounded-full" : "rounded-[1px]"} ${BG[s.method]}`}
      />
      <span className="font-semibold text-stone-700 dark:text-stone-200">
        {s.method}
      </span>
      <span className="text-stone-600 dark:text-stone-300">{text}</span>
      <span className="ml-auto text-stone-400 tabular-nums">n={num(s.n)}</span>
    </li>
  );
}

function Table({ all }: { all: Series[] }) {
  const kelas = Array.from(
    new Set(all.flatMap((s) => s.classes.map((c) => c.kelas))),
  ).sort((a, b) => a - b);
  const cell = (s: Series, k: number) => {
    const c = s.classes.find((c) => c.kelas === k);
    return c ? `${c.k}/${c.n}` : "–";
  };
  return (
    <table className="mt-1 w-full text-xs tabular-nums">
      <thead>
        <tr className="text-stone-500 dark:text-stone-400">
          <th className="text-left font-semibold">{t("Skor")}</th>
          {all.map((s) => (
            <th key={s.method} className="text-right font-semibold">
              {s.method}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {kelas.map((k) => (
          <tr key={k} className="text-stone-700 dark:text-stone-300">
            <td>
              {score2(k)}–{score2(k + 0.05)}
            </td>
            {all.map((s) => (
              <td key={s.method} className="text-right">
                {cell(s, k)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function PrecisionByScore({
  points,
  mode,
  target,
  excluded = {},
  limit,
}: {
  points: Point[];
  mode: UnsureMode;
  target: number;
  /* "species|method" -> share of Not sure, for the groups over the limit */
  excluded?: Record<string, number>;
  limit: number;
}) {
  const species = useMemo(
    () => Array.from(new Set(points.map((p) => p[0]))).sort(),
    [points],
  );
  const bySpecies = useMemo(
    () =>
      species.map((sp) => {
        const mine = points.filter((p) => p[0] === sp);
        return {
          species: sp,
          all: METHODS.map((m) => series(mine, m, mode)),
        };
      }),
    [species, points, mode],
  );

  if (species.length === 0)
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t("Belum ada jawaban untuk klip sampel musim (2a).")}
      </p>
    );

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {bySpecies.map(({ species, all }) => (
        <figure
          key={species}
          className="flex flex-col gap-1 rounded-xl border border-stone-100 p-3 dark:border-stone-700"
        >
          <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
            {species}
          </figcaption>
          <ChartDownload
            title={`${species} · ${t("peluang benar menurut skor BirdNET")}`}
            file={`rimba-presisi-${slug(species)}-${mode}`}
          >
            <Chart all={all} target={target} />
          </ChartDownload>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            {t("Peluang benar ≥ {p} mulai:", { p: pct(target) })}
          </p>
          <ul className="flex flex-col gap-0.5 text-xs">
            {all.map((s) => (
              <Threshold
                key={s.method}
                s={s}
                target={target}
                out={excluded[`${species}|${s.method}`]}
                limit={limit}
              />
            ))}
          </ul>
          <details className="text-xs">
            <summary className="cursor-pointer text-stone-500 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-200">
              {t("Lihat tabel (benar/terjawab per kelas)")}
            </summary>
            <Table all={all} />
          </details>
        </figure>
      ))}
    </div>
  );
}

/* ---- Diagnostic: is "Not sure" like a wrong claim or like a coin toss? ----
 * Share of Not sure answers per 0.05 score class, mono and beam, all species
 * of the season sample (2a) together, with a logistic fit of Not sure on the
 * logit of the score. Falling with the score = Not sure behaves like a false
 * claim (supports counting it as wrong, Petry et al. 2026); flat = no link to
 * the score (supports leaving it out, Navine et al. 2024). Reported only: it
 * does not change the rule chosen for the analysis. */

type Reason = { metode: string; alasan: string | null };
const FIXED_REASONS = ["samar", "tumpang tindih", "mirip spesies lain"];

/** Petry et al. 2026: no threshold where more than 15% are Not sure. One
 * decimal, so 15.2% does not read as "15% > 15%". */
export function excludedText(out: number, limit: number) {
  return t("dikeluarkan: Tidak yakin {p} > {lim}", {
    p: `${(100 * out).toLocaleString(locale(), { maximumFractionDigits: 1 })}%`,
    lim: pct(limit),
  });
}

function unsureSeries(points: Point[], method: Method) {
  const scores: number[] = [];
  const unsure: boolean[] = [];
  const by = new Map<number, Cls>();
  for (const [, m, skor, kelas, jawaban] of points) {
    if (m !== method || skor == null || jawaban == null) continue;
    const u = jawaban === "tidak yakin";
    scores.push(skor);
    unsure.push(u);
    if (kelas != null) {
      const c = by.get(kelas) ?? { kelas, n: 0, k: 0 };
      c.n += 1;
      c.k += u ? 1 : 0;
      by.set(kelas, c);
    }
  }
  return {
    method,
    n: scores.length,
    k: unsure.filter(Boolean).length,
    classes: Array.from(by.values()).sort((a, b) => a.kelas - b.kelas),
    fit: fitLogit(scores, unsure),
    lo: scores.length ? Math.min(...scores) : 0,
    hi: scores.length ? Math.max(...scores) : 0,
  };
}
type USeries = ReturnType<typeof unsureSeries>;

function UnsureChart({ all }: { all: USeries[] }) {
  const peak = Math.max(
    0.05,
    ...all.flatMap((s) => s.classes.map((c) => c.k / c.n)),
  );
  const top = Math.min(1, Math.ceil(peak / 0.1) * 0.1);
  const y = (p: number) => T + (1 - p / top) * (H - T - B);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img">
      {[0, top / 2, top].map((p) => (
        <g key={p}>
          <line
            x1={L}
            x2={W - R}
            y1={y(p)}
            y2={y(p)}
            className="stroke-stone-200 dark:stroke-stone-700"
            strokeWidth={1}
          />
          <text
            x={L - 4}
            y={y(p) + 3}
            textAnchor="end"
            className="fill-stone-500 text-[9px] dark:fill-stone-400"
          >
            {pct(p)}
          </text>
        </g>
      ))}
      {[0.1, 0.25, 0.5, 0.75, 1].map((v) => (
        <text
          key={v}
          x={sx(v)}
          y={H - 6}
          textAnchor={v === 1 ? "end" : "middle"}
          className="fill-stone-500 text-[9px] dark:fill-stone-400"
        >
          {score2(v)}
        </text>
      ))}
      {all.map((s) =>
        typeof s.fit === "string" ? null : (
          <polyline
            key={s.method}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            className={STROKE[s.method]}
            points={Array.from({ length: 41 }, (_, i) => {
              const v = lineLo(s) + ((lineHi(s) - lineLo(s)) * i) / 40;
              const p = Math.min(top, predict(s.fit as LogitFit, v));
              return `${sx(v).toFixed(1)},${y(p).toFixed(1)}`;
            }).join(" ")}
          />
        ),
      )}
      {all.map((s) =>
        s.classes.map((c) => {
          const p = c.k / c.n;
          const ci = wilson(c.k, c.n);
          const cx = sx(c.kelas + 0.025),
            cy = y(p);
          return (
            <g key={`${s.method}${c.kelas}`}>
              {s.method === "mono" ? (
                <circle
                  cx={cx}
                  cy={cy}
                  r={3.5}
                  className={`${FILL.mono} stroke-white dark:stroke-stone-800`}
                  strokeWidth={1.5}
                />
              ) : (
                <rect
                  x={cx - 3.5}
                  y={cy - 3.5}
                  width={7}
                  height={7}
                  rx={1}
                  className={`${FILL.beam} stroke-white dark:stroke-stone-800`}
                  strokeWidth={1.5}
                />
              )}
              <circle cx={cx} cy={cy} r={8} fill="transparent">
                <title>
                  {t(
                    "{m} · skor {a}–{b}: {k} dari {n} Tidak yakin ({p}, 95% CI {lo}–{hi})",
                    {
                      m: s.method,
                      a: score2(c.kelas),
                      b: score2(c.kelas + 0.05),
                      k: c.k,
                      n: c.n,
                      p: pct(p),
                      lo: ci ? pct(ci[0]) : "–",
                      hi: ci ? pct(ci[1]) : "–",
                    },
                  )}
                </title>
              </circle>
            </g>
          );
        }),
      )}
    </svg>
  );
}

function TrendLine({ s }: { s: USeries }) {
  let text: string;
  if (typeof s.fit === "string") {
    text = {
      sedikit: t("belum cukup jawaban ({n} dari minimal {m})", {
        n: s.n,
        m: MIN_FIT,
      }),
      seragam:
        s.k === 0 ? t("belum ada Tidak yakin") : t("semua jawaban Tidak yakin"),
      terpisah: t("jawaban terpisah sempurna oleh skor, kurva tidak stabil"),
    }[s.fit];
  } else {
    const from = predict(s.fit, lineLo(s));
    const to = predict(s.fit, lineHi(s));
    const lo = s.fit.b - 1.96 * s.fit.seB,
      hi = s.fit.b + 1.96 * s.fit.seB;
    const range = t("model: {a} di skor {s1} → {b} di skor {s2}", {
      a: pct(from),
      s1: score2(lineLo(s)),
      b: pct(to),
      s2: score2(lineHi(s)),
    });
    text =
      {
        turun: t(
          "turun dengan skor: mirip klaim salah, mendukung aturan dihitung salah (Petry)",
        ),
        datar: t(
          "belum terlihat tren dengan skor: condong ke aturan dibuang (Navine), kalau jawaban sudah banyak",
        ),
        naik: t(
          "naik dengan skor: tidak cocok dengan kedua hipotesis, perlu dicek",
        ),
      }[trend(s.fit)] +
      " (" +
      range +
      "; " +
      t("kemiringan logit {b}, 95% CI {lo} s/d {hi}", {
        b: score2(s.fit.b),
        lo: score2(lo),
        hi: score2(hi),
      }) +
      ")";
  }
  return (
    <li className="flex items-baseline gap-1.5">
      <span
        className={`inline-block h-2 w-2 shrink-0 ${s.method === "mono" ? "rounded-full" : "rounded-[1px]"} ${BG[s.method]}`}
      />
      <span className="font-semibold text-stone-700 dark:text-stone-200">
        {s.method}
      </span>
      <span className="text-stone-600 dark:text-stone-300">
        {s.n > 0 &&
          t("{p} Tidak yakin dari {n} jawaban;", {
            p: pct(s.k / s.n),
            n: num(s.n),
          })}{" "}
        {text}
      </span>
    </li>
  );
}

function ReasonTable({ reasons }: { reasons: Reason[] }) {
  const label = (a: string | null) =>
    a == null
      ? t("tanpa alasan")
      : FIXED_REASONS.includes(a)
        ? tagValue(a)
        : t("diketik sendiri");
  const rows = [
    ...FIXED_REASONS.map((a) => label(a)),
    t("diketik sendiri"),
    t("tanpa alasan"),
  ];
  const count = new Map<string, number>();
  const total: Record<Method, number> = { mono: 0, beam: 0 };
  for (const r of reasons) {
    if (r.metode !== "mono" && r.metode !== "beam") continue;
    total[r.metode] += 1;
    const k = `${label(r.alasan)}|${r.metode}`;
    count.set(k, (count.get(k) ?? 0) + 1);
  }
  if (total.mono + total.beam === 0)
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t("Belum ada jawaban Tidak yakin.")}
      </p>
    );
  return (
    <table className="w-full max-w-xl text-sm tabular-nums">
      <thead>
        <tr className="text-xs font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
          <th className="py-1 text-left">{t("Alasan")}</th>
          {METHODS.map((m) => (
            <th key={m} className="py-1 text-right">
              {m} (n={num(total[m])})
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows
          .filter((row) => METHODS.some((m) => count.get(`${row}|${m}`)))
          .map((row) => (
            <tr
              key={row}
              className="border-t border-stone-100 text-stone-800 dark:border-stone-700/60 dark:text-stone-200"
            >
              <td className="py-1">{row}</td>
              {METHODS.map((m) => {
                const c = count.get(`${row}|${m}`) ?? 0;
                return (
                  <td key={m} className="py-1 text-right">
                    {num(c)}{" "}
                    <span className="text-stone-500 dark:text-stone-400">
                      ({total[m] ? pct(c / total[m]) : "–"})
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
      </tbody>
    </table>
  );
}

export function UnsureDiagnostics({
  points,
  reasons,
}: {
  points: Point[];
  reasons: Reason[];
}) {
  const all = useMemo(
    () => METHODS.map((m) => unsureSeries(points, m)),
    [points],
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <figure className="flex flex-col gap-2">
        <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
          {t("% Tidak yakin menurut skor (semua spesies, klip 2a)")}
        </figcaption>
        <div className="max-w-sm">
          <ChartDownload
            title={t("% Tidak yakin menurut skor (semua spesies, klip 2a)")}
            file="rimba-tidak-yakin-menurut-skor"
          >
            <UnsureChart all={all} />
          </ChartDownload>
        </div>
        <ul className="flex flex-col gap-1 text-xs">
          {all.map((s) => (
            <TrendLine key={s.method} s={s} />
          ))}
        </ul>
      </figure>
      <figure className="flex flex-col gap-2">
        <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
          {t("Alasan Tidak yakin per metode (semua klip, 2a dan 2b)")}
        </figcaption>
        <ReasonTable reasons={reasons} />
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {t(
            'Porsi "samar / jauh" yang lebih besar di satu metode bisa menandakan suaranya lebih lemah (SNR lebih rendah) di metode itu.',
          )}
        </p>
      </figure>
    </div>
  );
}

/* ---- Sounds one method missed (Rifqi 19 Dec 2026) ----
 * For the season-sample clips of one method that WCS confirmed (Ya), the
 * other method's BirdNET score in the same 3 s window: any claim (>= 0.10,
 * the lowest score stored) or a claim at the other method's own threshold for
 * the chosen target. Beam Ya clips without a mono claim are sounds mono
 * missed. Exploratory (Konsep Tahap 2, layer 3); recall itself stays with
 * stage 1 and the N_TP ratio. The other method gets no threshold where the
 * 15% rule excludes it, as in the precision curves (Rifqi 20 Dec 2026). */

function otherThreshold(
  points: Point[],
  other: Method,
  mode: UnsureMode,
  target: number,
): number | null {
  const s = series(points, other, mode);
  if (typeof s.fit === "string") return null;
  const v = scoreFor(s.fit, target);
  return v === "naik" || v > 0.9999 ? null : Math.max(0.1, v);
}

function MissedTable({
  points,
  method,
  mode,
  target,
  excluded,
  limit,
}: {
  points: Point[];
  method: Method;
  mode: UnsureMode;
  target: number;
  excluded: Record<string, number>;
  limit: number;
}) {
  const other: Method = method === "beam" ? "mono" : "beam";
  const species = Array.from(new Set(points.map((p) => p[0]))).sort();
  const rows = species.map((sp) => {
    const mine = points.filter((p) => p[0] === sp);
    const yes = mine.filter(
      (p) => p[1] === method && p[4] === "ya" && p[5] != null,
    );
    const out = excluded[`${sp}|${other}`];
    const thr = out != null ? null : otherThreshold(mine, other, mode, target);
    return {
      sp,
      out,
      n: yes.length,
      any: yes.filter((p) => (p[5] ?? 0) > 0).length,
      thr,
      atThr: thr == null ? null : yes.filter((p) => (p[5] ?? 0) >= thr).length,
    };
  });
  const n = rows.reduce((a, r) => a + r.n, 0);
  const any = rows.reduce((a, r) => a + r.any, 0);
  const cell = (k: number | null, of: number) =>
    k == null || of === 0 ? (
      "–"
    ) : (
      <>
        {pct(k / of)}{" "}
        <span className="text-stone-500 dark:text-stone-400">({num(k)})</span>
      </>
    );
  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
        {t("Klip {m} yang dijawab Ya: apakah {o} juga mengklaim?", {
          m: method,
          o: other,
        })}
      </figcaption>
      <table className="w-full text-xs tabular-nums">
        <thead className="text-stone-500 dark:text-stone-400">
          <tr>
            <th className="py-1 text-left">{t("Spesies")}</th>
            <th className="py-1 text-right">{t("Ya")}</th>
            <th className="py-1 text-right">
              {t("{o} ada klaim", { o: other })}
            </th>
            <th className="py-1 text-right">
              {t("{o} ≥ ambangnya", { o: other })}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.sp}
              className="border-t border-stone-100 text-stone-800 dark:border-stone-700/60 dark:text-stone-200"
            >
              <td className="py-1">{r.sp}</td>
              <td className="py-1 text-right">{num(r.n)}</td>
              <td className="py-1 text-right">{cell(r.any, r.n)}</td>
              <td
                className="py-1 text-right"
                title={
                  r.out != null
                    ? `${other}: ${excludedText(r.out, limit)}`
                    : r.thr == null
                      ? t("ambang {o} belum bisa dihitung", { o: other })
                      : t("ambang {o}: skor ≥ {s}", {
                          o: other,
                          s: score2(r.thr),
                        })
                }
              >
                {cell(r.atThr, r.n)}
              </td>
            </tr>
          ))}
          <tr className="border-t border-stone-200 font-semibold text-stone-800 dark:border-stone-600 dark:text-stone-100">
            <td className="py-1">{t("Semua")}</td>
            <td className="py-1 text-right">{num(n)}</td>
            <td className="py-1 text-right">{cell(any, n)}</td>
            <td className="py-1 text-right" />
          </tr>
        </tbody>
      </table>
    </figure>
  );
}

export function MissedByOther({
  points,
  mode,
  target,
  excluded = {},
  limit = 0.15,
}: {
  points: Point[];
  mode: UnsureMode;
  target: number;
  /** species|method -> Not sure share, for the 15% rule (main mode only) */
  excluded?: Record<string, number>;
  limit?: number;
}) {
  if (!points.some((p) => p[5] != null))
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t(
          "Skor metode lain di jendela yang sama belum diimpor ke proyek ini.",
        )}
      </p>
    );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {(["beam", "mono"] as const).map((m) => (
        <MissedTable
          key={m}
          points={points}
          method={m}
          mode={mode}
          target={target}
          excluded={excluded}
          limit={limit}
        />
      ))}
    </div>
  );
}
