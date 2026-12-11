/* RIMBA: the practice clip of the "Dengar pilihan" introduction.
 *
 * A real 6 s recording from Way Canguk (MAARU 2D400, 8 May 2026 17:45, mono
 * channel, BirdNET: Square-tailed Drongo-Cuckoo 0.96; not one of the stage 2
 * clips or species), shipped as a static 16 kHz WAV peak-normalised to
 * −1 dBFS. A loud insect drone (5.5–7 kHz) runs through the whole clip; the
 * bird sings a rising series of notes (2.5 → 3.3 kHz) from 1.7 to 3.8 s. A box
 * around the series below the drone hears the bird clearly; a box that reaches
 * the drone still hears it. Nothing is sent to the server but the GET of the
 * file.
 */

export const CLIP_URL = "/intro/dengar-pilihan.wav";
export const SR = 16000;
export const SECONDS = 6;
export const NYQUIST = SR / 2;

/** Drone and bird bands, measured on the clip, used to check the practice box. */
export const DRONE = { low: 5500, high: 7000 };
export const BIRD = { low: 2400, high: 3400 };
/** Time span of the bird's note series (s). */
export const CALL = { t0: 1.65, t1: 3.8 };
/** Highest box top that still leaves the drone out (the filter needs room). */
export const MAX_TOP = DRONE.low - 700;

/** Samples of a mono 16-bit PCM WAV at SR, as floats in [-1, 1]. */
export function parseWav(buf: ArrayBuffer): Float32Array<ArrayBuffer> {
  const v = new DataView(buf);
  const tag = (o: number) =>
    String.fromCharCode(
      v.getUint8(o),
      v.getUint8(o + 1),
      v.getUint8(o + 2),
      v.getUint8(o + 3),
    );
  if (tag(0) !== "RIFF" || tag(8) !== "WAVE") throw new Error("not a WAV file");
  let o = 12;
  let fmt = false;
  while (o + 8 <= v.byteLength) {
    const id = tag(o);
    const size = v.getUint32(o + 4, true);
    if (id === "fmt ") {
      const format = v.getUint16(o + 8, true);
      const channels = v.getUint16(o + 10, true);
      const rate = v.getUint32(o + 12, true);
      const bits = v.getUint16(o + 22, true);
      if (format !== 1 || channels !== 1 || rate !== SR || bits !== 16)
        throw new Error("expected mono 16-bit PCM at 16 kHz");
      fmt = true;
    } else if (id === "data" && fmt) {
      const n = Math.floor(Math.min(size, v.byteLength - o - 8) / 2);
      const y = new Float32Array(n);
      for (let i = 0; i < n; i++)
        y[i] = v.getInt16(o + 8 + 2 * i, true) / 32768;
      return y;
    }
    o += 8 + size + (size % 2);
  }
  throw new Error("WAV without audio data");
}

/** Fetch and decode the practice clip. */
export async function loadClip(): Promise<Float32Array<ArrayBuffer>> {
  const r = await fetch(CLIP_URL);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return parseWav(await r.arrayBuffer());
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

/** What is wrong with a practice box, or null when it frames the bird's
 * note series without the drone. */
export function boxProblem(b: Box): "drone" | "miss" | "narrow" | null {
  const hitsCall = b.t0 < CALL.t1 && b.t1 > CALL.t0;
  const overlapsBird = b.f0 < BIRD.high && b.f1 > BIRD.low;
  if (!hitsCall || !overlapsBird) return "miss";
  if (b.f1 > MAX_TOP) return "drone";
  if (
    Math.min(b.f1, BIRD.high) - Math.max(b.f0, BIRD.low) <
    0.5 * (BIRD.high - BIRD.low)
  )
    return "narrow";
  return null;
}
