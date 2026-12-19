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

/* ---- inter-annotator agreement (stage 2 repeats, Rifqi 19 Dec 2026) ----
 * cohenKappa: Cohen's kappa of paired answers (a[i], b[i]), any categories.
 * fleissKappa: Fleiss' kappa when every item has two answers but the two
 * annotators change from item to item (Cohen's kappa assumes two fixed
 * raters). kappaCI: 95% percentile bootstrap over items (seeded, so the page
 * shows the same interval on every load). null when kappa is undefined (all
 * answers in one category). */

export type Kappa = { kappa: number; po: number; pe: number; n: number };

export function cohenKappa(a: string[], b: string[]): Kappa | null {
  const n = a.length;
  if (n === 0 || b.length !== n) return null;
  const cats = Array.from(new Set([...a, ...b]));
  let agree = 0;
  const ca = new Map<string, number>();
  const cb = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    if (a[i] === b[i]) agree++;
    ca.set(a[i], (ca.get(a[i]) ?? 0) + 1);
    cb.set(b[i], (cb.get(b[i]) ?? 0) + 1);
  }
  const po = agree / n;
  const pe = cats.reduce(
    (s, c) => s + ((ca.get(c) ?? 0) / n) * ((cb.get(c) ?? 0) / n),
    0,
  );
  if (pe >= 1) return null;
  return { kappa: (po - pe) / (1 - pe), po, pe, n };
}

export function fleissKappa(a: string[], b: string[]): Kappa | null {
  const n = a.length;
  if (n === 0 || b.length !== n) return null;
  const tot = new Map<string, number>();
  let agree = 0;
  for (let i = 0; i < n; i++) {
    tot.set(a[i], (tot.get(a[i]) ?? 0) + 1);
    tot.set(b[i], (tot.get(b[i]) ?? 0) + 1);
    if (a[i] === b[i]) agree++;
  }
  // with two answers per item, P_i is 1 when they agree and 0 otherwise
  const po = agree / n;
  let pe = 0;
  tot.forEach((c) => (pe += (c / (2 * n)) ** 2));
  if (pe >= 1) return null;
  return { kappa: (po - pe) / (1 - pe), po, pe, n };
}

function rng(seed: number) {
  // mulberry32
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function kappaCI(
  a: string[],
  b: string[],
  f: (a: string[], b: string[]) => Kappa | null = cohenKappa,
  reps = 2000,
  seed = 20261219,
): [number, number] | null {
  const n = a.length;
  if (n < 2) return null;
  const r = rng(seed);
  const ks: number[] = [];
  for (let k = 0; k < reps; k++) {
    const sa: string[] = [];
    const sb: string[] = [];
    for (let i = 0; i < n; i++) {
      const j = Math.floor(r() * n);
      sa.push(a[j]);
      sb.push(b[j]);
    }
    const v = f(sa, sb);
    if (v) ks.push(v.kappa);
  }
  if (ks.length < reps / 2) return null;
  ks.sort((x, y) => x - y);
  const q = (p: number) =>
    ks[Math.min(ks.length - 1, Math.floor(p * ks.length))];
  return [q(0.025), q(0.975)];
}
