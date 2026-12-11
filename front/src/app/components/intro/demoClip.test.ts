import { readFileSync } from "fs";
import { join } from "path";

import {
  BIRD,
  CALL,
  DRONE,
  MAX_TOP,
  SECONDS,
  SR,
  boxProblem,
  parseWav,
  spectrogram,
} from "./demoClip";

describe("practice clip", () => {
  const file = readFileSync(
    join(__dirname, "../../../../public/intro/dengar-pilihan.wav"),
  );
  const y = parseWav(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
  );

  test("6 s mono at 16 kHz, -1 dBFS peak", () => {
    expect(y.length).toBe(SR * SECONDS);
    let peak = 0;
    for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
    expect(20 * Math.log10(peak)).toBeCloseTo(-1, 1);
  });

  test("rejects other WAV formats", () => {
    const bad = new ArrayBuffer(44);
    expect(() => parseWav(bad)).toThrow();
  });

  test("drone is louder than the call, the call stands out in its band", () => {
    const { data, frames, bins } = spectrogram(y);
    const hz = (b: number) => (b * SR) / 2 / (bins - 1);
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
    // the drone is why the filter helps
    expect(power(DRONE.low, DRONE.high, CALL.t0, CALL.t1)).toBeGreaterThan(
      power(BIRD.low, BIRD.high, CALL.t0, CALL.t1) + 6,
    );
    // the call is there: its band is louder during the call than before it
    const width = (t0: number, t1: number) => 10 * Math.log10(t1 - t0);
    expect(
      power(BIRD.low, BIRD.high, CALL.t0, CALL.t1) - width(CALL.t0, CALL.t1),
    ).toBeGreaterThan(power(BIRD.low, BIRD.high, 4.0, 5.0) - width(4, 5) + 6);
    // and the gap below the drone is quiet, so the box has room
    expect(power(4000, MAX_TOP, CALL.t0, CALL.t1)).toBeLessThan(
      power(DRONE.low, DRONE.high, CALL.t0, CALL.t1) - 15,
    );
  });

  test("box rules", () => {
    const t0 = CALL.t0 - 0.1;
    const t1 = CALL.t1 + 0.1;
    expect(boxProblem({ t0, t1, f0: 2000, f1: 4000 })).toBeNull();
    expect(boxProblem({ t0: 2.5, t1: 3, f0: 2200, f1: 3600 })).toBeNull();
    expect(boxProblem({ t0, t1, f0: 2000, f1: 6500 })).toBe("drone");
    expect(boxProblem({ t0, t1, f0: 2000, f1: 5000 })).toBe("drone");
    expect(boxProblem({ t0, t1, f0: 300, f1: 1500 })).toBe("miss");
    expect(boxProblem({ t0: 4.2, t1: 5.8, f0: 2000, f1: 4000 })).toBe("miss");
    expect(boxProblem({ t0, t1, f0: 3100, f1: 3600 })).toBe("narrow");
  });
});
