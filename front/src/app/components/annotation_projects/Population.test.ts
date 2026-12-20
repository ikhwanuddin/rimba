import { estimate } from "@/app/components/annotation_projects/Population";

describe("season estimate (Tseng et al. 2025)", () => {
  const pools: [string, string, number, number][] = [
    ["A", "mono", 0.1, 100],
    ["A", "mono", 0.15, 50],
    ["A", "mono", 0.2, 30], // not answered yet
  ];
  const pts = (kelas: number, ya: number, other: number, j = "tidak") =>
    Array.from({ length: ya + other }, (_, i) => [
      "A",
      "mono",
      kelas + 0.01,
      kelas,
      i < ya ? "ya" : j,
    ]) as [string, string, number, number, string][];
  it("weights each class by its pool", () => {
    const e = estimate(
      [...pts(0.1, 5, 5), ...pts(0.15, 10, 0)],
      pools,
      "A",
      "mono",
      "salah",
      0.9,
    );
    expect(e.ntp).toBeCloseTo(100, 6);
    expect(e.covered).toBe(150);
    expect(e.claims).toBe(180);
    expect(e.v).toBeGreaterThan(0);
  });
  it("drops Not sure only in the sensitivity mode", () => {
    const p = [...pts(0.1, 5, 5, "tidak yakin")];
    expect(estimate(p, pools, "A", "mono", "salah", 0.9).ntp).toBeCloseTo(
      50,
      6,
    );
    expect(estimate(p, pools, "A", "mono", "buang", 0.9).ntp).toBeCloseTo(
      100,
      6,
    );
  });
  it("gives no at-threshold count when the 15% rule excludes it", () => {
    // correct share rises with score, so the curve gives a threshold
    const p = [...pts(0.1, 2, 8), ...pts(0.15, 6, 4), ...pts(0.2, 10, 0)];
    const t = 0.5;
    const kept = estimate(p, pools, "A", "mono", "salah", t);
    expect(kept.thr).not.toBeNull();
    expect(kept.ntpAt).not.toBeNull();
    const out = estimate(p, pools, "A", "mono", "salah", t, true);
    expect(out.thr).toBeNull();
    expect(out.ntpAt).toBeNull();
    expect(out.ntp).toBeCloseTo(kept.ntp, 9);
  });
});
