/* RIMBA: small statistics for the admin report.
 *
 * wilson: 95% Wilson score interval of a proportion (better than the normal
 * approximation for small n or proportions near 0 or 1).
 * fitLogit / scoreFor: logistic regression of "correct" on the logit of the
 * BirdNET score, and the score at which the fitted probability of a correct
 * detection reaches a target (Wood & Kahl 2024, J. Ornithol.). With the stage 2
 * design (the same number of clips drawn per 0.05 score class) the sample is
 * chosen by score only, so P(correct | score) is estimated without bias. */

export function wilson(
  k: number,
  n: number,
  z = 1.96,
): [number, number] | null {
  if (n <= 0) return null;
  const p = k / n;
  const z2 = z * z;
  const mid = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half =
    (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

const logit = (p: number) => Math.log(p / (1 - p));
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
/* BirdNET scores of exactly 0 or 1 would make the logit infinite */
const clip = (s: number) => Math.min(0.9999, Math.max(0.0001, s));

/* seB = standard error of the slope (from the information matrix) */
export type LogitFit = { a: number; b: number; n: number; seB: number };

/* Why a fit is missing: too few answers, only one kind of answer, or the
 * answers split perfectly by score (no finite slope). */
export type NoFit = "sedikit" | "seragam" | "terpisah";

export const MIN_FIT = 20; // answers needed before a curve is drawn

export function fitLogit(
  scores: number[],
  correct: boolean[],
): LogitFit | NoFit {
  const n = scores.length;
  const k = correct.filter(Boolean).length;
  if (n < MIN_FIT) return "sedikit";
  if (k === 0 || k === n) return "seragam";
  const x = scores.map((s) => logit(clip(s)));
  const y = correct.map((c) => (c ? 1 : 0));
  // Newton-Raphson (IRLS) for intercept a and slope b
  let a = logit(k / n);
  let b = 0;
  for (let it = 0; it < 100; it++) {
    let g0 = 0,
      g1 = 0,
      h00 = 0,
      h01 = 0,
      h11 = 0;
    for (let i = 0; i < n; i++) {
      const p = sigmoid(a + b * x[i]);
      const w = p * (1 - p);
      g0 += y[i] - p;
      g1 += (y[i] - p) * x[i];
      h00 += w;
      h01 += w * x[i];
      h11 += w * x[i] * x[i];
    }
    const det = h00 * h11 - h01 * h01;
    if (!(det > 1e-12)) return "terpisah";
    const da = (h11 * g0 - h01 * g1) / det;
    const db = (h00 * g1 - h01 * g0) / det;
    a += da;
    b += db;
    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b) > 50)
      return "terpisah";
    if (Math.abs(da) < 1e-8 && Math.abs(db) < 1e-8) break;
  }
  let h00 = 0,
    h01 = 0,
    h11 = 0;
  for (let i = 0; i < n; i++) {
    const p = sigmoid(a + b * x[i]);
    const w = p * (1 - p);
    h00 += w;
    h01 += w * x[i];
    h11 += w * x[i] * x[i];
  }
  const seB = Math.sqrt(h00 / (h00 * h11 - h01 * h01));
  return { a, b, n, seB };
}

export function predict(fit: LogitFit, score: number): number {
  return sigmoid(fit.a + fit.b * logit(clip(score)));
}

/* Score where the fitted probability of a correct detection equals target.
 * "naik" = never: the probability does not rise with the score. */
export function scoreFor(fit: LogitFit, target: number): number | "naik" {
  if (fit.b <= 0) return "naik";
  return sigmoid((logit(target) - fit.a) / fit.b);
}

/* Direction of the slope with its 95% interval: "turun" (falls with the
 * score), "naik" (rises) or "datar" (the interval includes 0). */
export function trend(fit: LogitFit): "turun" | "naik" | "datar" {
  const lo = fit.b - 1.96 * fit.seB,
    hi = fit.b + 1.96 * fit.seB;
  return hi < 0 ? "turun" : lo > 0 ? "naik" : "datar";
}
