/* RIMBA: guided practice for "Dengar pilihan" (listening selection).
 *
 * Opened by FeatureIntroGate (twice per account, and on request). The annotator works through a
 * real Way Canguk clip (demoClip.ts) with the same controls and keys as the
 * real annotation page: listen to the whole clip, press F and drag a box
 * around the bird's note series below the insect drone, compare the filtered selection with the
 * full clip, then remove the box with Esc. Nothing is sent to the server
 * until the last step, and then only the fact that the practice was finished
 * (the clip itself is a static file).
 * Playback is filtered in the browser (Web Audio Butterworth, order 10 like
 * the server's zero-phase order-5 filter) and scaled to a -1 dBFS peak. */
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  PauseIcon,
  PlayIcon,
  ShieldCheckIcon,
  SpeakerWaveIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import classNames from "classnames";
import {
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { locale, t } from "@/lib/i18n";

import {
  BIRD,
  type Box,
  CALL,
  DRONE,
  NYQUIST,
  SECONDS,
  SR,
  boxProblem,
  loadClip,
  peakNormalise,
  spectrogramImage,
} from "./demoClip";

const MIN_SECONDS = 0.1;
const MIN_HZ = 100;
const ORDER = 10;
/** Seconds of a playback that count as "listened". */
const HEARD = 1.5;
/** Where the example box sits (around the note series). */
const HINT: Box = {
  t0: CALL.t0 - 0.1,
  t1: CALL.t1 + 0.1,
  f0: BIRD.low - 300,
  f1: BIRD.high + 400,
};

type Kind = "full" | "sel";

const STEPS = ["Dengar", "Pilih", "Bandingkan", "Hapus", "Siap"];

const fmt = (v: number, d = 1) =>
  v.toLocaleString(locale(), {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });

/** Butterworth sections (Q per biquad) for an even order. */
const QS = Array.from(
  { length: ORDER / 2 },
  (_, k) => 1 / (2 * Math.sin(((2 * k + 1) * Math.PI) / (2 * ORDER))),
);

async function renderSelection(clip: Float32Array<ArrayBuffer>, b: Box) {
  const len = Math.ceil((b.t1 - b.t0) * SR);
  const off = new OfflineAudioContext(1, len, SR);
  const buf = off.createBuffer(1, clip.length, SR);
  buf.copyToChannel(clip, 0);
  const src = off.createBufferSource();
  src.buffer = buf;
  let node: AudioNode = src;
  const chain = (type: BiquadFilterType, f: number) => {
    for (const q of QS) {
      const bq = off.createBiquadFilter();
      bq.type = type;
      bq.frequency.value = f;
      bq.Q.value = q;
      node.connect(bq);
      node = bq;
    }
  };
  if (b.f0 > 50) chain("highpass", b.f0);
  if (b.f1 < NYQUIST - 50) chain("lowpass", b.f1);
  node.connect(off.destination);
  src.start(0, b.t0, b.t1 - b.t0);
  const out = await off.startRendering();
  return peakNormalise(out.getChannelData(0).slice());
}

export default function ListenIntro({
  onDone,
  busy,
  error,
}: {
  onDone: () => void;
  busy: boolean;
  error: string | null;
}) {
  const [step, setStep] = useState(0);
  const [clip, setClip] = useState<Float32Array<ArrayBuffer> | null>(null);
  const [clipError, setClipError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const ctx = useRef<AudioContext | null>(null);
  const source = useRef<AudioBufferSourceNode | null>(null);
  const raf = useRef<number>(0);
  const start = useRef<{ t: number; f: number } | null>(null);
  const lastGood = useRef<Box | null>(null);

  const [playing, setPlaying] = useState<Kind | null>(null);
  const [head, setHead] = useState<number | null>(null);
  const [loop, setLoop] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [heard, setHeard] = useState({ full: false, sel: false });
  const [heardAll, setHeardAll] = useState(false);
  const [good, setGood] = useState(false);
  const [cleared, setCleared] = useState(false);

  const problem = box && !drawing ? boxProblem(box) : null;

  useEffect(() => {
    let live = true;
    setClipError(false);
    loadClip().then(
      (y) => live && setClip(y),
      () => live && setClipError(true),
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !clip) return;
    const img = spectrogramImage(clip);
    c.width = img.width;
    c.height = img.height;
    c.getContext("2d")?.putImageData(img, 0, 0);
  }, [clip, step]);

  const stop = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (source.current) {
      source.current.onended = null;
      try {
        source.current.stop();
      } catch {
        // already stopped
      }
      source.current = null;
    }
    setPlaying(null);
    setHead(null);
  }, []);

  useEffect(
    () => () => {
      stop();
      ctx.current?.close();
    },
    [stop],
  );

  const play = useCallback(
    async (kind: Kind, b: Box | null = box) => {
      stop();
      if (!clip || (kind === "sel" && !b)) return;
      const ac = (ctx.current ??= new AudioContext());
      await ac.resume();
      const data = kind === "full" ? clip : await renderSelection(clip, b!);
      const buf = ac.createBuffer(1, data.length, SR);
      buf.copyToChannel(data, 0);
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = kind === "sel" && loop;
      src.connect(ac.destination);
      const t0 = kind === "full" ? 0 : b!.t0;
      const dur = buf.duration;
      const began = ac.currentTime;
      src.onended = () => {
        if (source.current !== src) return;
        source.current = null;
        cancelAnimationFrame(raf.current);
        setPlaying(null);
        setHead(null);
        if (kind === "full") setHeardAll(true);
      };
      src.start();
      source.current = src;
      setPlaying(kind);
      const tick = () => {
        const el = ac.currentTime - began;
        setHead(t0 + (src.loop ? el % dur : Math.min(el, dur)));
        if (el >= Math.min(HEARD, dur * 0.9)) {
          setHeard((h) => (h[kind] ? h : { ...h, [kind]: true }));
        }
        raf.current = requestAnimationFrame(tick);
      };
      tick();
    },
    [box, clip, loop, stop],
  );

  const toggle = useCallback(
    (kind: Kind) => (playing === kind ? stop() : play(kind)),
    [play, playing, stop],
  );

  const clear = useCallback(() => {
    if (drawing) {
      setDrawing(false);
      return;
    }
    if (!box) return;
    if (playing === "sel") stop();
    setBox(null);
    if (step === 4) setCleared(true);
  }, [box, drawing, playing, step, stop]);

  const toggleDraw = useCallback(() => {
    if (step < 2) return;
    setDrawing((d) => !d);
  }, [step]);

  // keys of the real page, caught before anything else on the page sees them
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      const act =
        k === " " && step >= 1
          ? () => toggle("full")
          : k === "f" && step >= 2
            ? toggleDraw
            : k === "p" && box
              ? () => toggle("sel")
              : k === "escape"
                ? clear
                : null;
      e.stopPropagation();
      if (act) {
        e.preventDefault();
        act();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [box, clear, step, toggle, toggleDraw]);

  // the step's goals
  useEffect(() => {
    if (box && !drawing && !boxProblem(box)) {
      lastGood.current = box;
      if (step === 2) setGood(true);
    }
  }, [box, drawing, step]);

  const done = [
    true,
    heardAll || heard.full,
    good,
    heard.sel && heard.full,
    cleared && !box,
    true,
  ][step];

  const go = (to: number) => {
    stop();
    if (to === 3) setHeard({ full: false, sel: false });
    if (to === 4) {
      setCleared(false);
      // the practice needs a box to remove
      if (!box && lastGood.current) setBox(lastGood.current);
    }
    if (to === 2 && !good) setBox(null);
    if (to < 2) setBox(null);
    setDrawing(false);
    setStep(to);
  };

  // drawing
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const r = layer.current!.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
    return { t: x * SECONDS, f: (1 - y) * NYQUIST };
  };
  const span = (a: { t: number; f: number }, b: { t: number; f: number }) => ({
    t0: Math.min(a.t, b.t),
    t1: Math.max(a.t, b.t),
    f0: Math.round(Math.min(a.f, b.f) / 10) * 10,
    f1: Math.round(Math.max(a.f, b.f) / 10) * 10,
  });
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = at(e);
    stop();
    setBox({ ...span(start.current, start.current) });
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current) setBox(span(start.current, at(e)));
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    const b = span(start.current, at(e));
    start.current = null;
    if (b.t1 - b.t0 < MIN_SECONDS || b.f1 - b.f0 < MIN_HZ) {
      setBox(null);
      return;
    }
    setBox(b);
    setDrawing(false);
    play("sel", b);
  };

  const x = (v: number) => `${(100 * v) / SECONDS}%`;
  const y = (v: number) => `${(100 * (NYQUIST - v)) / NYQUIST}%`;

  const spectro = (
    <div className="relative select-none overflow-hidden rounded-xl bg-[#440154] shadow-inner ring-1 ring-black/10">
      <canvas
        ref={canvas}
        className="block h-44 w-full sm:h-56"
        style={{ imageRendering: "auto" }}
        aria-label={t("Spektrogram klip latihan")}
      />
      {!clip && (
        <div className="absolute inset-0 z-50 flex items-center justify-center gap-3 text-sm text-white/90">
          {clipError ? (
            <>
              {t("Klip latihan gagal dimuat.")}
              <button
                type="button"
                onClick={() => setAttempt((a) => a + 1)}
                className="rounded-lg bg-white/90 px-3 py-1 font-medium text-stone-800 hover:bg-white"
              >
                {t("Coba lagi")}
              </button>
            </>
          ) : (
            <span className="animate-pulse">{t("Memuat klip latihan…")}</span>
          )}
        </div>
      )}
      {clip && (
        <span className="pointer-events-none absolute bottom-1 right-2 rounded bg-black/40 px-1.5 text-[10px] text-white/80">
          {t("Rekaman asli Way Canguk")}
        </span>
      )}
      {/* frequency ticks */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-full text-[10px] font-medium text-white/70">
        {[2000, 4000, 6000].map((f) => (
          <div
            key={f}
            className="absolute left-0 flex w-full -translate-y-1/2 items-center gap-1"
            style={{ top: y(f) }}
          >
            <span className="rounded-r bg-black/30 px-1">{f / 1000} kHz</span>
            <span className="h-px flex-1 bg-white/10" />
          </div>
        ))}
      </div>
      {/* callouts while learning what is where */}
      {step <= 2 && !box && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute right-2 flex -translate-y-1/2 items-center gap-1 rounded-full bg-rose-600/90 px-2 py-0.5 text-[11px] font-semibold text-white shadow"
            style={{ top: y((DRONE.low + DRONE.high) / 2) }}
          >
            {t("dengung serangga")}
          </div>
          <div
            className={classNames(
              "absolute rounded-md ring-2 ring-sky-300/80",
              step === 1 && "animate-pulse",
            )}
            style={{
              left: x(CALL.t0 - 0.05),
              width: x(CALL.t1 - CALL.t0 + 0.1),
              top: y(BIRD.high + 150),
              height: `${(100 * (BIRD.high - BIRD.low + 300)) / NYQUIST}%`,
            }}
          >
            <span className="absolute -bottom-6 left-0 whitespace-nowrap rounded-full bg-sky-600/90 px-2 py-0.5 text-[11px] font-semibold text-white shadow">
              {t("kicau burung")}
            </span>
          </div>
        </div>
      )}
      {/* example box while drawing */}
      {step === 2 && drawing && !box && (
        <div
          className="pointer-events-none absolute animate-pulse rounded-sm border-2 border-dashed border-white/80"
          style={{
            left: x(HINT.t0),
            width: x(HINT.t1 - HINT.t0),
            top: y(HINT.f1),
            height: `${(100 * (HINT.f1 - HINT.f0)) / NYQUIST}%`,
          }}
        >
          <span className="absolute -top-6 left-0 whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-800">
            {t("contoh: seret seperti ini")}
          </span>
        </div>
      )}
      {/* the selection: darken outside, dashed box */}
      {box && (
        <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
          <div
            className="absolute border-2 border-dashed border-amber-300"
            style={{
              left: x(box.t0),
              width: x(box.t1 - box.t0),
              top: y(box.f1),
              height: `${(100 * (box.f1 - box.f0)) / NYQUIST}%`,
              boxShadow: "0 0 0 9999px rgba(0,0,0,0.6)",
            }}
          />
        </div>
      )}
      {head != null && (
        <div
          className="pointer-events-none absolute inset-y-0 z-40 w-0.5 bg-amber-300 shadow-[0_0_6px_rgba(252,211,77,0.9)]"
          style={{ left: x(head) }}
        />
      )}
      {drawing && (
        <div
          ref={layer}
          role="presentation"
          className="absolute inset-0 z-50 cursor-crosshair touch-none select-none rounded-xl ring-2 ring-inset ring-amber-400"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
      )}
    </div>
  );

  const fullButton = (
    <Control
      onClick={() => toggle("full")}
      active={playing === "full"}
      icon={playing === "full" ? PauseIcon : PlayIcon}
      kbd={t("Spasi")}
    >
      {playing === "full" ? t("Jeda") : t("Putar klip penuh")}
    </Control>
  );

  const toolbar = (
    <div className="flex flex-row flex-wrap items-center gap-2 text-sm">
      {fullButton}
      {step >= 2 && (
        <button
          type="button"
          aria-pressed={drawing}
          onClick={toggleDraw}
          className={classNames(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
            drawing
              ? "border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-900/40 dark:text-amber-100"
              : "border-stone-300 bg-white text-stone-700 hover:border-emerald-600 hover:text-emerald-800 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200",
            step === 2 &&
              !drawing &&
              !box &&
              "ring-4 ring-amber-300/70 motion-safe:animate-pulse",
          )}
        >
          <SpeakerWaveIcon className="h-4 w-4" aria-hidden="true" />
          {t("Dengar pilihan")}
          <Kbd>F</Kbd>
        </button>
      )}
      {box && !drawing && (
        <>
          <button
            type="button"
            onClick={() => toggle("sel")}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 font-semibold text-white shadow-sm hover:bg-emerald-800"
          >
            {playing === "sel" ? (
              <PauseIcon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PlayIcon className="h-4 w-4" aria-hidden="true" />
            )}
            {playing === "sel" ? t("Jeda") : t("Putar pilihan")}
            <Kbd dark>P</Kbd>
          </button>
          <label className="inline-flex h-9 items-center gap-1.5 text-stone-700 dark:text-stone-200">
            <input
              type="checkbox"
              checked={loop}
              onChange={(e) => setLoop(e.target.checked)}
              className="h-4 w-4 accent-emerald-700"
            />
            {t("Ulang")}
          </label>
          <span className="tabular-nums text-stone-600 dark:text-stone-300">
            {fmt(box.f0 / 1000)}–{fmt(box.f1 / 1000)} kHz · {fmt(box.t0)}–
            {fmt(box.t1)} s
          </span>
          <button
            type="button"
            onClick={clear}
            className={classNames(
              "inline-flex h-9 items-center gap-1 rounded-lg border border-stone-300 px-2.5 text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-700",
              step === 4 &&
                "ring-4 ring-amber-300/70 motion-safe:animate-pulse",
            )}
          >
            <XMarkIcon className="h-4 w-4" aria-hidden="true" />
            {t("Hapus")}
            <Kbd>Esc</Kbd>
          </button>
        </>
      )}
      {drawing && (
        <span className="text-amber-800 dark:text-amber-200">
          {t("Seret kotak di sekitar suara yang ingin didengar.")}
        </span>
      )}
    </div>
  );

  const feedback =
    step === 2 && box && !drawing ? (
      problem === null ? (
        <Note tone="good">
          {t(
            "Pas! Kotakmu mengurung kicau dan meninggalkan dengung serangga di luar. Dengar: kicaunya jauh lebih jelas.",
          )}
        </Note>
      ) : (
        <Note tone="warn">
          {problem === "drone"
            ? t(
                "Kotakmu masih mengenai dengung serangga, jadi dengungnya ikut terdengar. Seret ulang dengan batas atas di bawah 4,5 kHz.",
              )
            : problem === "miss"
              ? t(
                  "Kotakmu belum mengenai kicau burung (deretan nada naik di sekitar 2,5–3,5 kHz, detik 1,7–3,8). Tekan Dengar pilihan lalu seret ulang.",
                )
              : t(
                  "Kotakmu hanya mengenai sebagian kicau. Buat sedikit lebih tinggi supaya seluruh kicau masuk.",
                )}{" "}
          {t("Tekan F untuk menyeret lagi.")}
        </Note>
      )
    ) : null;

  return (
    <div className="flex flex-col">
      {/* header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-600 px-5 pb-5 pt-5 text-white sm:px-7">
        <div className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-amber-300/20 blur-2xl" />
        <div className="relative flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-emerald-950">
            {t("Baru")}
          </span>
          <span className="text-sm text-emerald-50/90">
            {t("Fitur baru di RIMBA")}
          </span>
        </div>
        <h2
          id="intro-title"
          className="relative mt-2 flex items-center gap-2 text-2xl font-bold sm:text-3xl"
        >
          <SpeakerWaveIcon className="h-7 w-7 text-amber-300" aria-hidden />
          {t("Dengar pilihan")}
        </h2>
        <p
          className={classNames(
            "relative mt-1 max-w-xl text-emerald-50/90",
            step > 0 && "hidden sm:block",
          )}
        >
          {t(
            "Saring dengung serangga, lalu dengarkan hanya suara di dalam kotak yang kamu pilih.",
          )}
        </p>
        {/* stepper */}
        {step > 0 && (
          <ol className="relative mt-4 grid grid-cols-5 gap-1.5">
            {STEPS.map((s, i) => {
              const n = i + 1;
              const state = n < step ? "done" : n === step ? "now" : "todo";
              return (
                <li key={s} className="flex flex-col gap-1">
                  <span
                    className={classNames(
                      "h-1.5 rounded-full transition-colors",
                      state === "todo" ? "bg-white/25" : "bg-amber-300",
                    )}
                  />
                  <span
                    className={classNames(
                      "hidden items-center gap-1 truncate text-xs sm:flex",
                      state === "now"
                        ? "font-bold text-white"
                        : "text-emerald-50/80",
                    )}
                  >
                    {state === "done" && (
                      <CheckIcon className="h-3 w-3 shrink-0" aria-hidden />
                    )}
                    {t(s)}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
        {step > 0 && (
          <p className="relative mt-1.5 text-xs text-emerald-50/90 sm:hidden">
            {t("Langkah {n} dari {total}:", { n: step, total: STEPS.length })}{" "}
            <span className="font-bold text-white">{t(STEPS[step - 1])}</span>
          </p>
        )}
      </div>

      {/* body */}
      <div className="flex flex-col gap-4 px-5 py-5 sm:px-7">
        {step === 0 && (
          <>
            <p className="text-stone-700 dark:text-stone-200">
              {t(
                "Kadang ada suara lain yang terus terdengar sepanjang klip, misalnya dengung serangga, sehingga kicau burung sulit didengar. Sekarang kamu bisa menyeret kotak di spektrogram: bagian di luar kotak digelapkan, dan yang diputar hanya waktu dan frekuensi di dalam kotak.",
              )}
            </p>
            <div className="pointer-events-none">{spectro}</div>
            <ul className="grid gap-2 text-sm sm:grid-cols-3">
              <Point title={t("Lebih jelas")}>
                {t("Dengung di frekuensi lain teredam, kicau tetap utuh.")}
              </Point>
              <Point title={t("Tidak mengubah soal")}>
                {t("Kotak pertanyaan tetap sama. Ini hanya alat bantu dengar.")}
              </Point>
              <Point title={t("Tercatat")}>
                {t("Pemakaiannya ikut tercatat bersama jawabanmu.")}
              </Point>
            </ul>
            <p className="text-sm text-stone-600 dark:text-stone-300">
              {t(
                "Ayo coba dulu dengan klip latihan. Hanya sekitar satu menit, dan tidak ada jawaban yang disimpan.",
              )}
            </p>
          </>
        )}

        {step >= 1 && step <= 4 && (
          <>
            <Task
              n={step}
              done={!!done}
              title={
                [
                  "",
                  t("Dengarkan klip latihan sampai habis"),
                  t(
                    "Tekan Dengar pilihan (F), lalu seret kotak di sekitar deretan kicau",
                  ),
                  t("Bandingkan: putar pilihan, lalu putar klip penuh"),
                  t("Hapus kotak dengan Esc"),
                ][step]
              }
            >
              {
                [
                  "",
                  t(
                    "Pita terang di atas 5 kHz (label merah) adalah dengung serangga yang terdengar sepanjang klip. Kicau burung ada di kotak biru, lebih pelan. Ini rekaman asli dari Way Canguk.",
                  ),
                  t(
                    "Kicau ada di sekitar 2,5–3,5 kHz, dengung di atas 5 kHz. Kotak yang baik mengurung kicau tanpa menyentuh dengung. Di ponsel, seret dengan jari.",
                  ),
                  t(
                    "Dengarkan bedanya. Centang Ulang kalau ingin pilihan diputar berulang.",
                  ),
                  t(
                    "Kalau sudah selesai mendengar, hapus kotak supaya kembali mendengar klip penuh.",
                  ),
                ][step]
              }
            </Task>
            {toolbar}
            {spectro}
            {feedback}
            {step === 3 && (
              <ul className="flex flex-wrap gap-2 text-sm">
                <Check ok={heard.sel}>{t("Putar pilihan (P)")}</Check>
                <Check ok={heard.full}>{t("Putar klip penuh (Spasi)")}</Check>
              </ul>
            )}
            {step === 1 && done && (
              <Note tone="good">
                {t("Dengungnya mengganggu, kan? Lanjut untuk menyaringnya.")}
              </Note>
            )}
            {step === 4 && done && (
              <Note tone="good">
                {t("Bagus. Kotaknya hilang dan klip kembali utuh.")}
              </Note>
            )}
          </>
        )}

        {step === 5 && (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <div className="relative">
              <span className="absolute inset-0 rounded-full bg-emerald-400/40 motion-safe:animate-ping" />
              <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg">
                <CheckIcon className="h-9 w-9" aria-hidden />
              </span>
            </div>
            <div>
              <p className="text-xl font-bold text-stone-900 dark:text-stone-50">
                {t("Kamu siap memakai Dengar pilihan")}
              </p>
              <p className="text-stone-600 dark:text-stone-300">
                {t("Yang perlu diingat:")}
              </p>
            </div>
            <div className="grid w-full gap-2 sm:grid-cols-3">
              <KeyCard
                k="F"
                button={t("Dengar pilihan")}
                text={t("seret kotak")}
              />
              <KeyCard
                k="P"
                button={t("Putar pilihan")}
                text={t("putar atau jeda pilihan")}
              />
              <KeyCard k="Esc" button={t("Hapus")} text={t("hapus kotak")} />
            </div>
            <ul className="w-full space-y-1.5 rounded-xl bg-stone-100 p-4 text-left text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-200">
              <li>
                {t(
                  "• Jawab tetap tentang suara di dalam kotak pertanyaan. Kotak Dengar pilihan tidak disimpan.",
                )}
              </li>
              <li>
                {t(
                  "• Pita frekuensi yang terakhir kamu dengar ikut tercatat bersama jawaban.",
                )}
              </li>
              <li>
                {t(
                  "• Filter tidak bisa memisahkan suara yang frekuensinya sama dengan serangga. Kalau tetap ragu, pilih Tidak yakin.",
                )}
              </li>
              <li>
                {t(
                  "• Latihan ini bisa dibuka lagi lewat tombol Fitur baru di atas, dan penjelasannya ada di Petunjuk.",
                )}
              </li>
            </ul>
            {error && (
              <Note tone="warn">
                {t("Gagal menyimpan, coba lagi.")} ({error})
              </Note>
            )}
          </div>
        )}
      </div>

      {/* footer */}
      <div className="flex flex-wrap items-center gap-3 border-t border-stone-200 bg-stone-50 px-5 py-3 dark:border-stone-700 dark:bg-stone-900/60 sm:px-7">
        <span className="mr-auto inline-flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
          <ShieldCheckIcon className="h-4 w-4 text-emerald-600" aria-hidden />
          {t("Latihan: tidak ada jawaban yang disimpan")}
        </span>
        {step > 0 && step < 5 && (
          <button
            type="button"
            onClick={() => go(step - 1)}
            className="inline-flex h-10 items-center gap-1 rounded-lg px-3 text-sm font-medium text-stone-600 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-700"
          >
            <ArrowLeftIcon className="h-4 w-4" aria-hidden />
            {t("Kembali")}
          </button>
        )}
        {step < 5 ? (
          <button
            type="button"
            disabled={!done}
            onClick={() => go(step + 1)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-500 dark:disabled:bg-stone-700 dark:disabled:text-stone-400"
            title={done ? undefined : t("Selesaikan langkah ini dulu")}
          >
            {step === 0 ? t("Mulai latihan") : t("Lanjut")}
            <ArrowRightIcon className="h-4 w-4" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onDone}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
          >
            {t("Mengerti, mulai bekerja")}
            <ArrowRightIcon className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

function Kbd({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <kbd
      className={classNames(
        "hidden rounded px-1 text-xs sm:inline [@media(hover:none)]:hidden",
        dark ? "bg-black/15" : "bg-black/10",
      )}
    >
      {children}
    </kbd>
  );
}

function Control({
  onClick,
  active,
  icon: Icon,
  kbd,
  children,
}: {
  onClick: () => void;
  active: boolean;
  icon: typeof PlayIcon;
  kbd: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={classNames(
        "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 font-medium shadow-sm transition-colors",
        active
          ? "border-emerald-700 bg-emerald-50 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100"
          : "border-stone-300 bg-white text-stone-700 hover:border-emerald-600 hover:text-emerald-800 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200",
      )}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
      {children}
      <Kbd>{kbd}</Kbd>
    </button>
  );
}

function Task({
  n,
  done,
  title,
  children,
}: {
  n: number;
  done: boolean;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <span
        className={classNames(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors",
          done
            ? "bg-emerald-600 text-white"
            : "bg-amber-100 text-amber-900 ring-2 ring-amber-300 dark:bg-amber-900/50 dark:text-amber-100",
        )}
      >
        {done ? <CheckIcon className="h-5 w-5" aria-hidden /> : n}
      </span>
      <div>
        <p className="font-semibold text-stone-900 dark:text-stone-50">
          {title}
        </p>
        <p className="text-sm text-stone-600 dark:text-stone-300">{children}</p>
      </div>
    </div>
  );
}

function Note({
  tone,
  children,
}: {
  tone: "good" | "warn";
  children: ReactNode;
}) {
  return (
    <p
      role="status"
      className={classNames(
        "rounded-lg px-3 py-2 text-sm",
        tone === "good"
          ? "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-100 dark:ring-emerald-800"
          : "bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-900/30 dark:text-amber-100 dark:ring-amber-800",
      )}
    >
      {children}
    </p>
  );
}

function Check({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li
      className={classNames(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 ring-1 transition-colors",
        ok
          ? "bg-emerald-600 text-white ring-emerald-600"
          : "bg-white text-stone-600 ring-stone-300 dark:bg-stone-800 dark:text-stone-300 dark:ring-stone-600",
      )}
    >
      {ok ? (
        <CheckIcon className="h-4 w-4" aria-hidden />
      ) : (
        <span className="h-3 w-3 rounded-full ring-2 ring-current" />
      )}
      {children}
    </li>
  );
}

function Point({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-100 dark:bg-emerald-900/20 dark:ring-emerald-900">
      <p className="font-semibold text-emerald-900 dark:text-emerald-200">
        {title}
      </p>
      <p className="text-stone-600 dark:text-stone-300">{children}</p>
    </li>
  );
}

function KeyCard({
  k,
  button,
  text,
}: {
  k: string;
  button: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-stone-200 bg-white p-3 text-left shadow-sm dark:border-stone-700 dark:bg-stone-800">
      {/* a key on computers, the button's name on touch screens */}
      <kbd className="min-w-[2.5rem] rounded-md border-b-4 border-stone-300 bg-stone-100 px-2 py-1 text-center font-mono text-sm font-bold text-stone-800 dark:border-stone-600 dark:bg-stone-700 dark:text-stone-100 [@media(hover:none)]:hidden">
        {k}
      </kbd>
      <span className="hidden whitespace-nowrap rounded-lg bg-emerald-700 px-2.5 py-1 text-sm font-semibold text-white [@media(hover:none)]:inline">
        {button}
      </span>
      <span className="text-sm text-stone-700 dark:text-stone-200">{text}</span>
    </div>
  );
}
