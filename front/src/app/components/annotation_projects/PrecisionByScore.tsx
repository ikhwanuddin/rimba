/* RIMBA: precision against BirdNET score, mono and beam side by side, one
 * small chart per species (admin report). Dots = share of correct answers in
 * each 0.05 score class (season sample 2a only); line = logistic regression on
 * the logit of the score (Wood & Kahl 2024); under each chart the score at
 * which the fitted probability of a correct detection reaches the chosen
 * target. "Not sure" answers count as wrong or are left out, as the report's
 * switch says. */
import { useMemo } from "react";

import { locale, num, t } from "@/lib/i18n";
import {
  type LogitFit,
  MIN_FIT,
  type NoFit,
  fitLogit,
  predict,
  scoreFor,
  wilson,
} from "@/lib/utils/stats";

export type UnsureMode = "salah" | "buang";
type Point = [string, string, number | null, number | null, string | null];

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
              const v = s.lo + ((s.hi - s.lo) * i) / 40;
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

function Threshold({ s, target }: { s: Series; target: number }) {
  let text: string;
  if (typeof s.fit === "string") {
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
}: {
  points: Point[];
  mode: UnsureMode;
  target: number;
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
          <Chart all={all} target={target} />
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            {t("Peluang benar ≥ {p} mulai:", { p: pct(target) })}
          </p>
          <ul className="flex flex-col gap-0.5 text-xs">
            {all.map((s) => (
              <Threshold key={s.method} s={s} target={target} />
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
