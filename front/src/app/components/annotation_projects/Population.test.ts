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
});
