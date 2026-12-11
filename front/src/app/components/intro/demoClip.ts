/* RIMBA: the practice clip of the "Dengar pilihan" introduction.
 *
 * Made in the browser, so the practice needs no recording, no server and saves
 * nothing: a loud insect drone (pulsing noise band at 5.0–6.2 kHz) through the
 * whole clip, and three quieter two-note bird phrases sweeping 3.3 → 2.1 kHz.
 * A box around a phrase below the drone hears the bird clearly; a box that
 * reaches the drone still hears it.
 */

export const SR = 16000;
export const SECONDS = 6;
export const NYQUIST = SR / 2;

/** Drone and bird bands, used to check the practice box. */
export const DRONE = { low: 5000, high: 6200 };
export const BIRD = { low: 2100, high: 3300 };
/** Start of each bird phrase (s) and its length (two notes). */
export const PHRASES = [0.9, 2.6, 4.3];
export const PHRASE_LEN = 0.5;

const NOTES = [
  { at: 0, dur: 0.22, f0: 3300, f1: 2300 },
  { at: 0.32, dur: 0.18, f0: 3000, f1: 2100 },
];

/** Small deterministic PRNG, so every annotator hears the same clip. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeClip(): Float32Array<ArrayBuffer> {
  const n = SR * SECONDS;
  const y = new Float32Array(n);
  const rand = rng(7);

  // insect drone: many close partials in the band, pulsing at 42 Hz
  const parts = Array.from({ length: 70 }, () => ({
    f: DRONE.low + rand() * (DRONE.high - DRONE.low),
    p: rand() * 2 * Math.PI,
  }));
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const am =
      0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * 42 * t), 2);
    let s = 0;
    for (const { f, p } of parts) s += Math.sin(2 * Math.PI * f * t + p);
    y[i] = 0.05 * am * s + 0.012 * (rand() * 2 - 1);
  }

  // bird: downward whistles, phase-continuous sweep, smooth envelope
  for (const start of PHRASES) {
    for (const note of NOTES) {
      const i0 = Math.round((start + note.at) * SR);
      const len = Math.round(note.dur * SR);
      let phase = 0;
      for (let k = 0; k < len; k++) {
        const u = k / len;
        const f = note.f0 + (note.f1 - note.f0) * u;
        phase += (2 * Math.PI * f) / SR;
        const env = Math.pow(Math.sin(Math.PI * u), 2);
        y[i0 + k] += 0.16 * env * Math.sin(phase);
      }
    }
  }

  return peakNormalise(y);
}

/** Scale to a −1 dBFS peak, as RIMBA does for filtered playback. */
export function peakNormalise<T extends Float32Array>(y: T): T {
  let peak = 0;
  for (let i = 0; i < y.length; i++) peak = Math.max(peak, Math.abs(y[i]));
  if (peak > 0) {
    const g = Math.pow(10, -1 / 20) / peak;
    for (let i = 0; i < y.length; i++) y[i] *= g;
  }
  return y;
}

function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(a * k);
        const s = Math.sin(a * k);
        const xr = re[i + k + len / 2] * c - im[i + k + len / 2] * s;
        const xi = re[i + k + len / 2] * s + im[i + k + len / 2] * c;
        re[i + k + len / 2] = re[i + k] - xr;
        im[i + k + len / 2] = im[i + k] - xi;
        re[i + k] += xr;
        im[i + k] += xi;
      }
    }
  }
}

/** Magnitude spectrogram in dB: frames × (win/2 + 1) bins, low to high. */
export function spectrogram(y: Float32Array, win = 512, hop = 96) {
  const frames = Math.floor((y.length - win) / hop) + 1;
  const bins = win / 2 + 1;
  const out = new Float32Array(frames * bins);
  const w = Float64Array.from(
    { length: win },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win),
  );
  const re = new Float64Array(win);
  const im = new Float64Array(win);
  for (let f = 0; f < frames; f++) {
    for (let i = 0; i < win; i++) {
      re[i] = y[f * hop + i] * w[i];
      im[i] = 0;
    }
    fft(re, im);
    for (let b = 0; b < bins; b++) {
      out[f * bins + b] =
        10 * Math.log10(re[b] * re[b] + im[b] * im[b] + 1e-12);
    }
  }
  return { data: out, frames, bins };
}

// viridis, 9 anchors (matplotlib), linearly interpolated
const VIRIDIS = [
  [68, 1, 84],
  [71, 44, 122],
  [59, 81, 139],
  [44, 113, 142],
  [33, 144, 141],
  [39, 173, 129],
  [92, 200, 99],
  [170, 220, 50],
  [253, 231, 37],
];

export function viridis(v: number): [number, number, number] {
  const x = Math.min(Math.max(v, 0), 1) * (VIRIDIS.length - 1);
  const i = Math.min(Math.floor(x), VIRIDIS.length - 2);
  const u = x - i;
  const a = VIRIDIS[i];
  const b = VIRIDIS[i + 1];
  return [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * u)) as [
    number,
    number,
    number,
  ];
}

/** Spectrogram as an image (width = frames, height = bins, high frequencies on top). */
export function spectrogramImage(y: Float32Array, range = 70): ImageData {
  const { data, frames, bins } = spectrogram(y);
  let max = -Infinity;
  for (let i = 0; i < data.length; i++) max = Math.max(max, data[i]);
  const img = new ImageData(frames, bins);
  for (let f = 0; f < frames; f++) {
    for (let b = 0; b < bins; b++) {
      const [r, g, bl] = viridis((data[f * bins + b] - (max - range)) / range);
      const o = ((bins - 1 - b) * frames + f) * 4;
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = bl;
      img.data[o + 3] = 255;
    }
  }
  return img;
}

export type Box = { t0: number; t1: number; f0: number; f1: number };

/** What is wrong with a practice box, or null when it frames a bird phrase
 * without the drone. */
export function boxProblem(b: Box): "drone" | "miss" | "narrow" | null {
  const hitsPhrase = PHRASES.some((p) => b.t0 < p + PHRASE_LEN && b.t1 > p);
  const overlapsBird = b.f0 < BIRD.high && b.f1 > BIRD.low;
  if (!hitsPhrase || !overlapsBird) return "miss";
  // the filter needs room to fall off before the drone starts
  if (b.f1 > DRONE.low - 700) return "drone";
  if (
    Math.min(b.f1, BIRD.high) - Math.max(b.f0, BIRD.low) <
    0.5 * (BIRD.high - BIRD.low)
  )
    return "narrow";
  return null;
}
