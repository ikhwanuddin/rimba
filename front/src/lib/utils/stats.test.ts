import {
  cohenKappa,
  fitLogit,
  fleissKappa,
  kappaCI,
  predict,
  scoreFor,
  trend,
  wilson,
} from "@/lib/utils/stats";

// reference values from statsmodels (Logit on logit(score); Wilson interval)
describe("wilson", () => {
  test("7 of 10", () => {
    const [lo, hi] = wilson(7, 10)!;
    expect(lo).toBeCloseTo(0.39678, 4);
    expect(hi).toBeCloseTo(0.89221, 4);
  });
  test("0 of 12 starts at 0", () => {
    const [lo, hi] = wilson(0, 12)!;
    expect(lo).toBe(0);
    expect(hi).toBeCloseTo(0.24249, 4);
  });
  test("no answers", () => expect(wilson(0, 0)).toBeNull());
});

describe("fitLogit (Wood & Kahl 2024)", () => {
  const s = [
    0.12, 0.15, 0.18, 0.22, 0.27, 0.31, 0.36, 0.41, 0.44, 0.48, 0.52, 0.57,
    0.61, 0.66, 0.7, 0.74, 0.79, 0.83, 0.88, 0.93, 0.96, 0.2, 0.5, 0.8,
  ];
  const y = [
    0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1,
  ].map(Boolean);

  test("matches statsmodels", () => {
    const fit = fitLogit(s, y);
    if (typeof fit === "string") throw new Error(fit);
    expect(fit.a).toBeCloseTo(0.40608, 4);
    expect(fit.b).toBeCloseTo(1.61455, 4);
    expect(fit.seB).toBeCloseTo(0.65398, 4);
    expect(trend(fit)).toBe("naik");
    expect(scoreFor(fit, 0.9)).toBeCloseTo(0.75201, 4);
    expect(predict(fit, scoreFor(fit, 0.9) as number)).toBeCloseTo(0.9, 6);
  });

  test("why there is no curve", () => {
    expect(fitLogit(s.slice(0, 10), y.slice(0, 10))).toBe("sedikit");
    expect(
      fitLogit(
        s,
        s.map(() => true),
      ),
    ).toBe("seragam");
    // every low score wrong, every high score right: no finite slope
    expect(
      fitLogit(
        s,
        s.map((v) => v > 0.5),
      ),
    ).toBe("terpisah");
  });
});

describe("agreement", () => {
  // reference values: sklearn cohen_kappa_score, statsmodels fleiss_kappa
  const a = [
    "ya",
    "ya",
    "tidak",
    "ya",
    "tidak yakin",
    "tidak",
    "ya",
    "ya",
    "tidak",
    "ya",
  ];
  const b = [
    "ya",
    "tidak",
    "tidak",
    "ya",
    "tidak",
    "tidak",
    "ya",
    "tidak yakin",
    "tidak",
    "ya",
  ];
  it("Cohen's kappa", () => {
    const k = cohenKappa(a, b)!;
    expect(k.kappa).toBeCloseTo(0.5, 6);
    expect(k.po).toBeCloseTo(0.7, 6);
  });
  it("Fleiss' kappa for two answers per item", () => {
    expect(fleissKappa(a, b)!.kappa).toBeCloseTo(0.4827586, 6);
  });
  it("undefined when everything is one category", () => {
    expect(cohenKappa(["ya", "ya"], ["ya", "ya"])).toBeNull();
  });
  it("bootstrap interval holds the estimate and is repeatable", () => {
    const ci = kappaCI(a, b)!;
    expect(ci[0]).toBeLessThan(0.5);
    expect(ci[1]).toBeGreaterThan(0.5);
    expect(kappaCI(a, b)).toEqual(ci);
  });
});
