/* RIMBA: "Dengar pilihan" (listening selection) for the annotator page.
 *
 * The annotator drags a box on the spectrogram; everything outside it is
 * darkened, and the box plays on its own: only its time span, band-passed to
 * its frequency range (zero-phase Butterworth on the server) and scaled to a
 * -1 dBFS peak, so a steady insect chorus outside the band drops away and the
 * candidate bird call is easier to hear. It is a listening aid only: the box is
 * not saved and the claim box is unchanged. Every filtered playback reports its
 * box (band and time span) through onListen, and the answer stores the last one (tag
 * "filter_dengar", admin report), so the paper can say how often it was used.
 * Keys: F draw a box, P play / pause it, Esc remove it. */
import {
  PauseIcon,
  PlayIcon,
  SpeakerWaveIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import classNames from "classnames";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactNode } from "react";
import { useHotkeys } from "react-hotkeys-hook";

import api from "@/app/api";

import { DEFAULT_AUDIO_SETTINGS } from "@/lib/constants";
import { locale, t } from "@/lib/i18n";
import type {
  AudioController,
  Recording,
  SpectrogramWindow,
} from "@/lib/types";

/** The box of a filtered playback: band (Hz) and time span (s in the recording). */
export type Band = { low: number; high: number; t0: number; t1: number };
type Box = { t0: number; t1: number; f0: number; f1: number };

/** Server filter order; sosfiltfilt doubles it (about 60 dB per octave). */
const FILTER_ORDER = 5;
/** A box smaller than this is a click, not a selection. */
const MIN_SECONDS = 0.1;
const MIN_HZ = 100;
/** Edges closer than this to 0 Hz / Nyquist get no low / high cut. */
const EDGE_HZ = 50;

const round10 = (f: number) => Math.round(f / 10) * 10;

/** "1,2–3,4 kHz" in the page language. */
function khz(b: Pick<Band, "low" | "high">) {
  const f = (v: number) =>
    (v / 1000).toLocaleString(locale(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  return `${f(b.low)}–${f(b.high)} kHz`;
}

function secs(a: number, b: number) {
  const f = (v: number) =>
    v.toLocaleString(locale(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  return `${f(a)}–${f(b)} s`;
}

/** The band as stored with the answer: "1200-3400" (Hz). */
export function bandText(b: Band) {
  return `${Math.round(b.low)}-${Math.round(b.high)}`;
}

/** The time span as stored with the answer: "1.50-4.20" (s). */
export function timeText(b: Band) {
  return `${b.t0.toFixed(2)}-${b.t1.toFixed(2)}`;
}

export default function ListenSelection({
  viewport,
  recording,
  audio,
  onListen,
  children,
}: {
  /** what the spectrogram shows (the whole clip on the annotator page) */
  viewport: SpectrogramWindow;
  recording: Recording;
  /** the main player: paused while the selection plays, and the other way round */
  audio: AudioController;
  onListen?: (band: Band) => void;
  /** the spectrogram canvas */
  children: ReactNode;
}) {
  const [drawing, setDrawing] = useState(false);
  const [box, setBox] = useState<Box | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [head, setHead] = useState<number | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const start = useRef<{ t: number; f: number } | null>(null);
  const player = useRef<HTMLAudioElement | null>(null);
  const nyquist = recording.samplerate / 2;

  const band = box ? { low: round10(box.f0), high: round10(box.f1) } : null;

  const stop = useCallback(() => {
    player.current?.pause();
    setPlaying(false);
    setHead(null);
  }, []);

  // one audio element for the life of the clip; stop it when the clip goes
  useEffect(() => {
    const el = new Audio();
    el.preload = "auto";
    player.current = el;
    return () => {
      el.pause();
      el.removeAttribute("src");
      player.current = null;
    };
  }, []);

  // the main player and the selection never play at the same time
  useEffect(() => {
    if (audio.isPlaying) stop();
  }, [audio.isPlaying, stop]);

  useEffect(() => {
    if (player.current) player.current.loop = loop;
  }, [loop]);

  const play = useCallback(
    (b: Box) => {
      const el = player.current;
      if (el == null) return;
      const low = round10(b.f0);
      const high = round10(b.f1);
      const url = api.audio.getDownloadUrl({
        recording,
        segment: { min: b.t0, max: b.t1 },
        parameters: {
          ...DEFAULT_AUDIO_SETTINGS,
          low_freq: low > EDGE_HZ ? low : null,
          high_freq: high < nyquist - EDGE_HZ ? high : null,
          filter_order: FILTER_ORDER,
        },
        normalize: true,
      });
      if (audio.isPlaying) audio.pause();
      if (el.src !== new URL(url, window.location.href).href) el.src = url;
      el.currentTime = 0;
      el.loop = loop;
      el.onended = () => {
        setPlaying(false);
        setHead(null);
      };
      el.ontimeupdate = () => setHead(b.t0 + el.currentTime);
      el.play()
        .then(() => {
          setPlaying(true);
          onListen?.({ low, high, t0: b.t0, t1: b.t1 });
        })
        .catch(() => setPlaying(false));
    },
    [recording, nyquist, audio, loop, onListen],
  );

  const toggle = useCallback(() => {
    if (box == null) return;
    if (playing) stop();
    else play(box);
  }, [box, playing, play, stop]);

  const clear = useCallback(() => {
    stop();
    setBox(null);
    setDrawing(false);
  }, [stop]);

  useHotkeys("f", () => setDrawing((d) => !d), {}, []);
  useHotkeys("p", toggle, { preventDefault: true }, [toggle]);
  useHotkeys("escape", clear, {}, [clear]);

  // pointer position -> (time, frequency) inside the visible window
  const at = (e: PointerEvent<HTMLDivElement>) => {
    const r = layer.current!.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
    const { time, freq } = viewport;
    return {
      t: time.min + x * (time.max - time.min),
      f: Math.min(Math.max(freq.max - y * (freq.max - freq.min), 0), nyquist),
    };
  };
  const span = (a: { t: number; f: number }, b: { t: number; f: number }) => ({
    t0: Math.min(a.t, b.t),
    t1: Math.max(a.t, b.t),
    f0: Math.min(a.f, b.f),
    f1: Math.max(a.f, b.f),
  });

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!drawing) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    stop();
    start.current = at(e);
    setBox(span(start.current, start.current));
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current == null) return;
    setBox(span(start.current, at(e)));
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (start.current == null) return;
    const b = span(start.current, at(e));
    start.current = null;
    setDrawing(false);
    if (b.t1 - b.t0 < MIN_SECONDS || b.f1 - b.f0 < MIN_HZ) {
      setBox(null);
      return;
    }
    setBox(b);
    play(b);
  };

  const { time, freq } = viewport;
  const xPct = (v: number) => (100 * (v - time.min)) / (time.max - time.min);
  const yPct = (v: number) => (100 * (freq.max - v)) / (freq.max - freq.min);

  return (
    <div
      className={classNames("flex flex-col gap-2", drawing && "select-none")}
    >
      <div className="flex flex-row flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          aria-pressed={drawing}
          onClick={() => setDrawing((d) => !d)}
          className={classNames(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
            drawing
              ? "border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-900/40 dark:text-amber-100"
              : "border-stone-300 bg-white text-stone-700 hover:border-emerald-600 hover:text-emerald-800 dark:border-stone-600 dark:bg-stone-800 dark:text-stone-200",
          )}
          title={t(
            "Seret kotak di spektrogram: hanya waktu dan frekuensi di dalam kotak yang diputar",
          )}
        >
          <SpeakerWaveIcon className="h-4 w-4" aria-hidden="true" />
          {t("Dengar pilihan")}
          <kbd className="hidden rounded bg-black/10 px-1 text-xs sm:inline [@media(hover:none)]:hidden">
            F
          </kbd>
        </button>
        {drawing ? (
          <span className="text-amber-800 dark:text-amber-200">
            {t("Seret kotak di sekitar suara yang ingin didengar.")}
          </span>
        ) : box && band ? (
          <>
            <button
              type="button"
              onClick={toggle}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 font-semibold text-white shadow-sm hover:bg-emerald-800"
            >
              {playing ? (
                <PauseIcon className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PlayIcon className="h-4 w-4" aria-hidden="true" />
              )}
              {playing ? t("Jeda") : t("Putar pilihan")}
              <kbd className="hidden rounded bg-black/15 px-1 text-xs sm:inline [@media(hover:none)]:hidden">
                P
              </kbd>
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
              {khz(band)} · {secs(box.t0, box.t1)}
            </span>
            <button
              type="button"
              onClick={clear}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-stone-300 px-2.5 text-stone-700 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-200 dark:hover:bg-stone-700"
              title={t("Hapus pilihan (Esc)")}
            >
              <XMarkIcon className="h-4 w-4" aria-hidden="true" />
              {t("Hapus")}
            </button>
          </>
        ) : null}
      </div>
      <div className="relative">
        {children}
        {box && (
          // darkens everything outside the box; labels (z-40) stay readable
          <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-md">
            <div
              className="absolute border-2 border-dashed border-amber-300"
              style={{
                left: `${xPct(box.t0)}%`,
                width: `${xPct(box.t1) - xPct(box.t0)}%`,
                top: `${yPct(box.f1)}%`,
                height: `${yPct(box.f0) - yPct(box.f1)}%`,
                boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.6)",
              }}
            />
            {head != null && (
              <div
                className="absolute w-0.5 bg-amber-300"
                style={{
                  left: `${xPct(head)}%`,
                  top: `${yPct(box.f1)}%`,
                  height: `${yPct(box.f0) - yPct(box.f1)}%`,
                }}
              />
            )}
          </div>
        )}
        {drawing && (
          <div
            ref={layer}
            className="absolute inset-0 z-50 cursor-crosshair touch-none select-none rounded-md ring-2 ring-amber-400"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={() => {
              start.current = null;
            }}
          />
        )}
      </div>
    </div>
  );
}
