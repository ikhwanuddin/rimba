/* RIMBA: two interface languages, Indonesian (written in the code) and English
 * (the dictionary in i18n_en.ts, keyed by the Indonesian text).
 *
 * The language is chosen once per page load, before anything renders
 * (see ClientProvider): a saved manual choice wins; otherwise Indonesian for
 * visitors in Indonesia and English elsewhere, from the country Cloudflare
 * reports at /cdn-cgi/trace. Without Cloudflare (local runs) the browser
 * language decides. Switching language saves the choice and reloads the page.
 */
import EN from "@/lib/i18n_en";

export type Lang = "id" | "en";

const SAVED = "rimba-lang";
const DETECTED = "rimba-lang-detected";

let lang: Lang = "id";

export function getLang(): Lang {
  return lang;
}

/** Locale for dates and numbers. */
export function locale(): string {
  return lang === "en" ? "en-GB" : "id-ID";
}

/** A count with the thousands separator of the interface language. */
export function num(n: number): string {
  return n.toLocaleString(locale());
}

/** Translate an Indonesian interface text; {name} placeholders are filled from vars. */
export function t(
  text: string,
  vars?: Record<string, string | number>,
): string {
  const key = text.trim();
  let out = lang === "en" ? (EN[key] ?? key) : key;
  if (key !== text) {
    const lead = text.slice(0, text.indexOf(key));
    out = lead + out + text.slice(lead.length + key.length);
  }
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      // numbers get the thousands separator of the interface language
      // (1.234 in Indonesian, 1,234 in English)
      out = out.replaceAll(`{${k}}`, typeof v === "number" ? num(v) : v);
    }
  }
  return out;
}

/*
 * Tag labels are data: they are stored once (in Indonesian for RIMBA's own
 * answer tags, in English for BirdNET species names) and only displayed in the
 * interface language. Stored keys and values never change; unknown ones are
 * shown as they are.
 */
const TAG_KEYS: Record<string, { id: string; en: string }> = {
  jawaban: { id: "jawaban", en: "answer" },
  alasan: { id: "alasan", en: "reason" },
  spesies_benar: { id: "spesies benar", en: "true species" },
  species: { id: "spesies", en: "species" },
};
const TAG_VALUES: Record<string, { id: string; en: string }> = {
  ya: { id: "ya", en: "yes" },
  tidak: { id: "tidak", en: "no" },
  "tidak yakin": { id: "tidak yakin", en: "not sure" },
  samar: { id: "samar / jauh", en: "faint / distant" },
  "tumpang tindih": { id: "tumpang tindih", en: "overlapping" },
  "mirip spesies lain": {
    id: "mirip spesies lain",
    en: "similar to another species",
  },
  "spesies lain": {
    id: "spesies lain (di luar daftar)",
    en: "another species (not in the list)",
  },
  "tidak dikenal": { id: "tidak dikenal", en: "unknown" },
  "bukan burung": { id: "bukan burung", en: "not a bird" },
  "tidak tahu": {
    id: "burung, spesies tidak tahu",
    en: "bird, species unknown",
  },
  "tidak ada suara": { id: "tidak ada suara", en: "no sound" },
};

/** Display name of a tag key in the interface language. */
export function tagKey(key: string): string {
  return TAG_KEYS[key]?.[lang] ?? key;
}

/** Display name of a tag value in the interface language. */
export function tagValue(value: string): string {
  return TAG_VALUES[value]?.[lang] ?? value;
}

/** "key: value" for titles and filter chips. */
export function tagText(tag: { key: string; value: string }): string {
  return `${tagKey(tag.key)}: ${tagValue(tag.value)}`;
}

/**
 * Pick one language from a two-language project text (name, description,
 * instructions): Indonesian first, then "=== EN ===", then English. The
 * separator may stand on its own line or inline. Texts without it are shown
 * as they are.
 */
export function localized(text: string): string {
  // Long texts put "=== EN ===" on its own line; one-line names (title fields
  // cannot hold a newline) use it inline: "Uji Bagian 2 === EN === Part 2 test".
  const parts = text.split(/\s*=== EN ===\s*/);
  if (parts.length < 2) return text;
  return (lang === "en" ? parts[1] : parts[0]).trim();
}

export function savedLang(): Lang | null {
  const s = localStorage.getItem(SAVED);
  return s === "id" || s === "en" ? s : null;
}

export function setLang(next: Lang) {
  localStorage.setItem(SAVED, next);
  window.location.reload();
}

async function country(): Promise<string | null> {
  try {
    const r = await fetch("/cdn-cgi/trace", {
      signal: AbortSignal.timeout(2000),
    });
    if (!r.ok) return null;
    const m = (await r.text()).match(/^loc=([A-Z]{2})$/m);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

/** Pick the language for this page load and apply it. */
export async function initLang(): Promise<void> {
  let l = savedLang() ?? (sessionStorage.getItem(DETECTED) as Lang | null);
  if (l !== "id" && l !== "en") {
    const c = await country();
    if (c) l = c === "ID" ? "id" : "en";
    else l = navigator.language.toLowerCase().startsWith("id") ? "id" : "en";
    sessionStorage.setItem(DETECTED, l);
  }
  lang = l;
  document.documentElement.lang = l;
}
