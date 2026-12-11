import {
  BIRD,
  DRONE,
  PHRASES,
  SECONDS,
  SR,
  boxProblem,
  makeClip,
  spectrogram,
} from "./demoClip";

describe("practice clip", () => {
  const y = makeClip();

  test("length and -1 dBFS peak", () => {
    expect(y.length).toBe(SR * SECONDS);
    let peak = 0;
    for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
    expect(20 * Math.log10(peak)).toBeCloseTo(-1, 3);
    expect(makeClip()[1234]).toBe(y[1234]); // same clip for everyone
  });

  test("drone is louder than the bird band, bird louder than the gap", () => {
    const { data, frames, bins } = spectrogram(y);
    const hz = (b: number) => (b * SR) / 2 / (bins - 1);
    const mean = (lo: number, hi: number, t0 = 0, t1 = SECONDS) => {
      // mean over frames of the loudest bin in the band (a whistle is a thin line)
      let s = 0;
      let n = 0;
      for (let f = 0; f < frames; f++) {
        const t = (f * 96 + 256) / SR;
        if (t < t0 || t > t1) continue;
        let top = -Infinity;
        for (let b = 0; b < bins; b++) {
          if (hz(b) >= lo && hz(b) < hi)
            top = Math.max(top, data[f * bins + b]);
        }
        s += top;
        n++;
      }
      return s / n;
    };
    // band power: the drone carries more energy than a whistle note
    const power = (lo: number, hi: number, t0: number, t1: number) => {
      let s = 0;
      for (let f = 0; f < frames; f++) {
        const t = (f * 96 + 256) / SR;
        if (t < t0 || t > t1) continue;
        for (let b = 0; b < bins; b++) {
          if (hz(b) >= lo && hz(b) < hi) s += 10 ** (data[f * bins + b] / 10);
        }
      }
      return 10 * Math.log10(s);
    };
    const n0 = PHRASES[0] + 0.03;
    const n1 = PHRASES[0] + 0.19;
    expect(power(DRONE.low, DRONE.high, n0, n1)).toBeGreaterThan(
      power(BIRD.low, BIRD.high, n0, n1) + 3,
    );
    // and the whistle stands well above the quiet gap below the drone
    expect(mean(BIRD.low, BIRD.high, n0, n1)).toBeGreaterThan(
      mean(3800, 4600) + 10,
    );
  });

  test("box rules", () => {
    const t0 = PHRASES[1] - 0.1;
    const t1 = PHRASES[1] + 0.6;
    expect(boxProblem({ t0, t1, f0: 1800, f1: 3700 })).toBeNull();
    expect(boxProblem({ t0, t1, f0: 1800, f1: 6500 })).toBe("drone");
    expect(boxProblem({ t0, t1, f0: 300, f1: 1200 })).toBe("miss");
    expect(boxProblem({ t0: 0, t1: 0.5, f0: 1800, f1: 3700 })).toBe("miss");
    expect(boxProblem({ t0, t1, f0: 2900, f1: 3500 })).toBe("narrow");
  });
});
