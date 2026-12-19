/* RIMBA: download a report chart as SVG or PNG (for slides and paper drafts).
 *
 * The charts draw with Tailwind classes, which do not travel with the SVG, so
 * every element of a copy gets its computed paint and text styles inlined. The
 * file has the card's background (light or dark, as on screen) and a title
 * line on top. PNG = the same SVG drawn on a canvas at 4x. */
import { type ReactNode, useRef } from "react";

import { t } from "@/lib/i18n";

const STYLES = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "stroke-opacity",
  "opacity",
  "font-size",
  "font-family",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
];
const TITLE = 18; // height of the title line, SVG units
const SCALE = 4;

function background(el: Element): string {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !c.startsWith("rgba(0, 0, 0, 0")) return c;
  }
  return "#ffffff";
}

function toSvg(
  svg: SVGSVGElement,
  title: string,
): { text: string; w: number; h: number } {
  const [, , w, h] = (svg.getAttribute("viewBox") ?? "0 0 300 170")
    .split(/\s+/)
    .map(Number);
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const src = [svg, ...Array.from(svg.querySelectorAll("*"))];
  const dst = [copy, ...Array.from(copy.querySelectorAll("*"))];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    const d = dst[i] as SVGElement;
    d.removeAttribute("class");
    d.setAttribute(
      "style",
      STYLES.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(";"),
    );
  });
  copy.querySelectorAll("title").forEach((n) => n.remove());
  const text = getComputedStyle(svg).color;
  const ns = "http://www.w3.org/2000/svg";
  const out = document.createElementNS(ns, "svg");
  out.setAttribute("xmlns", ns);
  out.setAttribute("viewBox", `0 0 ${w} ${h + TITLE}`);
  out.setAttribute("width", String(w));
  out.setAttribute("height", String(h + TITLE));
  const bg = document.createElementNS(ns, "rect");
  bg.setAttribute("width", "100%");
  bg.setAttribute("height", "100%");
  bg.setAttribute("fill", background(svg));
  out.appendChild(bg);
  const cap = document.createElementNS(ns, "text");
  cap.setAttribute("x", "6");
  cap.setAttribute("y", "13");
  cap.setAttribute(
    "style",
    `fill:${text};font-size:10px;font-weight:600;font-family:${getComputedStyle(svg).fontFamily}`,
  );
  cap.textContent = title;
  out.appendChild(cap);
  const g = document.createElementNS(ns, "g");
  g.setAttribute("transform", `translate(0 ${TITLE})`);
  Array.from(copy.childNodes).forEach((n) => g.appendChild(n));
  out.appendChild(g);
  return {
    text: new XMLSerializer().serializeToString(out),
    w,
    h: h + TITLE,
  };
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function slug(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function ChartDownload({
  title,
  file,
  children,
}: {
  title: string;
  file: string;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const go = (kind: "svg" | "png") => {
    const svg = box.current?.querySelector("svg");
    if (!svg) return;
    const { text, w, h } = toSvg(svg, title);
    const blob = new Blob([text], { type: "image/svg+xml;charset=utf-8" });
    if (kind === "svg") return save(blob, `${file}.svg`);
    const img = new Image();
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w * SCALE;
      c.height = h * SCALE;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => b && save(b, `${file}.png`), "image/png");
    };
    img.src = url;
  };
  return (
    <div className="flex flex-col gap-1">
      <div ref={box}>{children}</div>
      <div className="flex justify-end gap-1 text-[10px]">
        <span className="text-stone-400 dark:text-stone-500">{t("Unduh")}</span>
        {(["svg", "png"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => go(k)}
            className="rounded border border-stone-200 px-1.5 uppercase text-stone-600 hover:bg-stone-100 dark:border-stone-600 dark:text-stone-300 dark:hover:bg-stone-700"
            aria-label={t("Unduh grafik {title} sebagai {kind}", {
              title,
              kind: k.toUpperCase(),
            })}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
}
