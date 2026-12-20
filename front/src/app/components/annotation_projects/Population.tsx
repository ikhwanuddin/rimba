/* RIMBA: season-wide estimates from the stratified sample (Tseng et al. 2025).
 *
 * Every 0.05 score class of a species x method got the same number of clips,
 * so the sample precision weighs classes equally. Weighting each class by the
 * claims it holds in the season pool (2a) gives
 *   N_TP = sum_k N_k p_k        (expected true positives in the season)
 *   precision = N_TP / sum_k N_k
 * Var(N_TP) = sum_k N_k^2 p~_k (1 - p~_k) / n_k (1 - n_k / N_k), with
 * p~ = (k + 1) / (n + 2) so classes with all-correct or all-wrong answers
 * still carry uncertainty. Recall ratio beam/mono = N_TP beam / N_TP mono
 * (Tseng et al. 2025): the true total is unknown, but it is the same for both
 * methods, so the ratio of true positives is the ratio of recalls. Interval on
 * the log scale (delta method). Only answered classes count; the share of the
 * season's claims they hold is shown. "At threshold" keeps the classes whose
 * lower edge is at or above each method's threshold for the chosen target;
 * a species x method the 15% rule excludes has no threshold here either
 * (Petry et al. 2026; Rifqi 20 Dec 2026). */
import { useMemo } from "react";

import { excludedText } from "@/app/components/annotation_projects/PrecisionByScore";

import { locale, num, t } from "@/lib/i18n";
import { fitLogit, scoreFor } from "@/lib/utils/stats";

type Point = [
  string,
  string,
  number | null,
  number | null,
  string | null,
  (number | null)?,
];
export type Pool = [string, string, number, number];
type Mode = "salah" | "buang";

const METHODS = ["mono", "beam"] as const;
const WIDTH = 0.05;

type Est = {
  claims: number; // all season claims of the species x method
  covered: number; // claims in answered classes
  ntp: number;
  v: number;
  ntpAt: number | null;
  vAt: number;
  thr: number | null;
};

export function estimate(
  points: Point[],
  pools: Pool[],
  sp: string,
  m: string,
  mode: Mode,
  target: number,
  out = false,
): Est {
  const cls = new Map<number, { n: number; k: number }>();
  const scores: number[] = [];
  const ok: boolean[] = [];
  for (const [s, me, skor, kelas, j] of points) {
    if (s !== sp || me !== m || kelas == null || j == null) continue;
    if (mode === "buang" && j === "tidak yakin") continue;
    const c = cls.get(kelas) ?? { n: 0, k: 0 };
    c.n += 1;
    c.k += j === "ya" ? 1 : 0;
    cls.set(kelas, c);
    if (skor != null) {
      scores.push(skor);
      ok.push(j === "ya");
    }
  }
  const fit = fitLogit(scores, ok);
  let thr: number | null = null;
  if (!out && typeof fit !== "string") {
    const v = scoreFor(fit, target);
    if (v !== "naik" && v <= 0.9999) thr = Math.max(0.1, v);
  }
  const edge =
    thr == null
      ? null
      : Math.round(Math.ceil(thr / WIDTH - 1e-9) * WIDTH * 100) / 100;
  let claims = 0,
    covered = 0,
    ntp = 0,
    v = 0,
    ntpAt = 0,
    vAt = 0;
  for (const [s, me, kelas, N] of pools) {
    if (s !== sp || me !== m) continue;
    claims += N;
    const c = cls.get(kelas);
    if (!c || c.n === 0) continue;
    covered += N;
    const p = c.k / c.n;
    const pt = (c.k + 1) / (c.n + 2);
    const vk = ((N * N * pt * (1 - pt)) / c.n) * Math.max(0, 1 - c.n / N);
    ntp += N * p;
    v += vk;
    if (edge != null && kelas >= edge - 1e-9) {
      ntpAt += N * p;
      vAt += vk;
    }
  }
  return {
    claims,
    covered,
    ntp,
    v,
    ntpAt: edge == null ? null : ntpAt,
    vAt,
    thr,
  };
}

const pct = (x: number) => `${Math.round(100 * x)}%`;
const n0 = (x: number) => num(Math.round(x));
const r2 = (x: number) =>
  x.toLocaleString(locale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const s2 = r2;

function ci(x: number, v: number): [number, number] {
  const h = 1.96 * Math.sqrt(v);
  return [Math.max(0, x - h), x + h];
}

function ratio(b: number, vb: number, m: number, vm: number) {
  if (b <= 0 || m <= 0) return null;
  const r = b / m;
  const se = Math.sqrt(vb / (b * b) + vm / (m * m));
  return { r, lo: r * Math.exp(-1.96 * se), hi: r * Math.exp(1.96 * se) };
}

const ROW =
  "border-t border-stone-100 text-stone-800 dark:border-stone-700/60 dark:text-stone-200";
const DIM = "text-stone-500 dark:text-stone-400";

export default function Population({
  points,
  pools,
  mode,
  target,
  excluded = {},
  limit = 0.15,
}: {
  points: Point[];
  pools: Pool[];
  mode: Mode;
  target: number;
  /** species|method -> Not sure share, for the 15% rule (main mode only) */
  excluded?: Record<string, number>;
  limit?: number;
}) {
  const rows = useMemo(() => {
    const species = Array.from(new Set(pools.map((p) => p[0]))).sort();
    return species.map((sp) => ({
      sp,
      est: Object.fromEntries(
        METHODS.map((m) => [
          m,
          estimate(
            points,
            pools,
            sp,
            m,
            mode,
            target,
            excluded[`${sp}|${m}`] != null,
          ),
        ]),
      ) as Record<(typeof METHODS)[number], Est>,
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, pools, mode, target, JSON.stringify(excluded)]);

  if (pools.length === 0)
    return (
      <p className={`text-sm ${DIM}`}>
        {t("Ukuran kolam klaim belum diimpor ke proyek ini.")}
      </p>
    );

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <figure className="flex flex-col gap-1 overflow-x-auto">
        <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
          {t("Perkiraan seluruh musim (klaim 2a)")}
        </figcaption>
        <table className="w-full text-xs tabular-nums">
          <thead className={DIM}>
            <tr>
              <th className="py-1 text-left">{t("Spesies")}</th>
              <th className="py-1 text-left">{t("Metode")}</th>
              <th className="py-1 text-right">{t("Klaim")}</th>
              <th className="py-1 text-right">{t("Presisi musim (95% CI)")}</th>
              <th className="py-1 text-right">{t("N_TP (95% CI)")}</th>
              <th className="py-1 text-right">{t("N_TP ≥ ambang")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.flatMap(({ sp, est }) =>
              METHODS.map((m, i) => {
                const e = est[m];
                const [lo, hi] = ci(e.ntp, e.v);
                return (
                  <tr
                    key={sp + m}
                    className={
                      i === 0 ? ROW : "text-stone-800 dark:text-stone-200"
                    }
                  >
                    <td className="py-1">{i === 0 ? sp : ""}</td>
                    <td className="py-1">{m}</td>
                    <td className="py-1 text-right">
                      {n0(e.claims)}
                      {e.claims > 0 && e.covered < e.claims && (
                        <span
                          className={`ml-1 ${DIM}`}
                          title={t(
                            "bagian klaim musim yang kelas skornya sudah terjawab",
                          )}
                        >
                          ({pct(e.covered / e.claims)})
                        </span>
                      )}
                    </td>
                    <td className="py-1 text-right">
                      {e.covered ? (
                        <>
                          {pct(e.ntp / e.covered)}{" "}
                          <span className={DIM}>
                            ({pct(lo / e.covered)}–
                            {pct(Math.min(1, hi / e.covered))})
                          </span>
                        </>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td className="py-1 text-right">
                      {e.covered ? (
                        <>
                          {n0(e.ntp)}{" "}
                          <span className={DIM}>
                            ({n0(lo)}–{n0(hi)})
                          </span>
                        </>
                      ) : (
                        "–"
                      )}
                    </td>
                    <td
                      className="py-1 text-right"
                      title={
                        excluded[`${sp}|${m}`] != null
                          ? excludedText(excluded[`${sp}|${m}`], limit)
                          : e.thr == null
                            ? t("ambang belum bisa dihitung")
                            : t("ambang: skor ≥ {s}", { s: s2(e.thr) })
                      }
                    >
                      {e.ntpAt == null ? "–" : n0(e.ntpAt)}
                    </td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      </figure>
      <figure className="flex flex-col gap-1 overflow-x-auto">
        <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
          {t("Rasio recall beam ÷ mono (N_TP beam ÷ N_TP mono)")}
        </figcaption>
        <table className="w-full text-xs tabular-nums">
          <thead className={DIM}>
            <tr>
              <th className="py-1 text-left">{t("Spesies")}</th>
              <th className="py-1 text-right">{t("Semua skor ≥ 0,10")}</th>
              <th className="py-1 text-right">
                {t("Di ambang masing-masing")}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ sp, est }) => {
              const all = ratio(
                est.beam.ntp,
                est.beam.v,
                est.mono.ntp,
                est.mono.v,
              );
              const at =
                est.beam.ntpAt != null && est.mono.ntpAt != null
                  ? ratio(
                      est.beam.ntpAt,
                      est.beam.vAt,
                      est.mono.ntpAt,
                      est.mono.vAt,
                    )
                  : null;
              const cell = (x: ReturnType<typeof ratio>) =>
                x ? (
                  <>
                    {r2(x.r)}×{" "}
                    <span className={DIM}>
                      ({r2(x.lo)}–{r2(x.hi)})
                    </span>
                  </>
                ) : (
                  "–"
                );
              return (
                <tr key={sp} className={ROW}>
                  <td className="py-1">{sp}</td>
                  <td className="py-1 text-right">{cell(all)}</td>
                  <td className="py-1 text-right">{cell(at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className={`text-xs ${DIM}`}>
          {t(
            "Rasio > 1: beam menemukan lebih banyak suara benar daripada mono. Hanya kelas skor yang sudah terjawab yang dihitung; angka bergerak selama anotasi.",
          )}
        </p>
      </figure>
    </div>
  );
}
