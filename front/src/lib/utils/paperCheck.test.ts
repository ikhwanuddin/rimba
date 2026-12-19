/* The paper figures (SEA analysis/gt_part2/paper_figures.py) recompute the
 * Laporan in Python. This test feeds the same answers to the Laporan's own
 * functions and requires the Python numbers: logistic fit, threshold, season
 * N_TP and its variance, Cohen's and Fleiss' kappa and the seeded bootstrap
 * interval. */
import {
  type Pool,
  estimate,
} from "@/app/components/annotation_projects/Population";
import type { Point } from "@/app/components/annotation_projects/PrecisionByScore";

import fixture from "./__fixtures__/paper_check.json";
import { cohenKappa, fitLogit, fleissKappa, kappaCI } from "./stats";

const points = fixture.points as unknown as Point[];
const pools = fixture.pools as unknown as Pool[];
const close = (a: number | null, b: number | null, d = 1e-6) => {
  if (a == null || b == null) return expect(a).toBe(b);
  expect(Math.abs(a - b)).toBeLessThan(d * Math.max(1, Math.abs(b)));
};

describe("paper figures equal the Laporan", () => {
  test.each(
    fixture.expected.estimate.map((e) => [e.species, e.metode, e.mode, e]),
  )("%s %s %s", (sp, m, mode, e) => {
    const ex = e as (typeof fixture.expected.estimate)[number];
    const scores: number[] = [];
    const ok: boolean[] = [];
    for (const p of points)
      if (p[0] === sp && p[1] === m && p[2] != null && p[4] != null) {
        if (mode === "buang" && p[4] === "tidak yakin") continue;
        scores.push(p[2]);
        ok.push(p[4] === "ya");
      }
    const fit = fitLogit(scores, ok);
    if (typeof ex.fit === "string") expect(fit).toBe(ex.fit);
    else if (typeof fit === "string") throw new Error(`fit ${fit}`);
    else {
      close(fit.a, ex.fit.a);
      close(fit.b, ex.fit.b);
      close(fit.seB, ex.fit.seB);
    }
    const got = estimate(
      points,
      pools,
      sp as string,
      m as string,
      mode as "salah" | "buang",
      fixture.target,
    );
    expect(got.claims).toBe(ex.claims);
    expect(got.covered).toBe(ex.covered);
    close(got.ntp, ex.ntp);
    close(got.v, ex.v);
    close(got.thr, ex.thr);
    close(got.ntpAt, ex.ntpAt);
    close(got.vAt, ex.vAt);
  });

  test("kappa and its bootstrap interval", () => {
    const a = fixture.pairs.map((p) => p[3] as string);
    const b = fixture.pairs.map((p) => p[4] as string);
    const k = fixture.expected.kappa;
    close(cohenKappa(a, b)!.kappa, k.cohen.kappa);
    close(fleissKappa(a, b)!.kappa, k.fleiss.kappa);
    const ci = kappaCI(a, b)!;
    close(ci[0], k.ci[0]);
    close(ci[1], k.ci[1]);
    const cf = kappaCI(a, b, fleissKappa)!;
    close(cf[0], k.ci_fleiss[0]);
    close(cf[1], k.ci_fleiss[1]);
  });
});
