/* RIMBA: Latin names for species labels and the Way Canguk list for the "what did you
 * hear" suggestions. The data lives in species_data.ts, generated with the eBird 2026
 * names by spatial-ecoacoustic-analysis species_lists/scripts/rimba_species_data.py.
 * Other spellings, pre-split labels and old Latin names lead to that one name. */
import { OLD_LATIN, SCIENTIFIC, SUMATRA, WAY_CANGUK } from "@/lib/species_data";

export { SCIENTIFIC, WAY_CANGUK };

const IN_WAY_CANGUK = new Set(WAY_CANGUK);

/** Name to show and save for a label. An old parent label from before a split (BirdNET
 * V2.4 "Black-capped Babbler") becomes the Sumatran species ("Malayan Black-capped
 * Babbler", Pellorneum nigrocapitatum; Pellorneum capistratum is now Java only). */
export function sumatran(common: string): string {
  return SUMATRA[common] ?? common;
}

/** Scientific name of a species label, or undefined when it is not a species. */
export function scientific(common: string): string | undefined {
  return SCIENTIFIC[sumatran(common)];
}

/** Common name for a typed scientific name (any case), so "malacopteron magnirostre"
 * is saved as "Moustached Babbler". Way Canguk names win over other spellings. */
export function commonFromScientific(text: string): string | undefined {
  const q = text.trim().toLowerCase();
  if (!q) return undefined;
  let hit: string | undefined;
  for (const [c, s] of Object.entries(SCIENTIFIC)) {
    if (s.toLowerCase() !== q) continue;
    if (IN_WAY_CANGUK.has(c)) return c;
    hit ??= c;
  }
  if (hit) return sumatran(hit);
  // old or IOC name: "Ixodia erythropthalmos" is saved as "Spectacled Bulbul"
  for (const [s, c] of Object.entries(OLD_LATIN))
    if (s.toLowerCase() === q) return c;
  return undefined;
}

const OTHER_NAMES = new Map<string, string>();
for (const [old, c] of [
  ...Object.entries(SUMATRA),
  ...Object.entries(OLD_LATIN),
])
  OTHER_NAMES.set(c, `${OTHER_NAMES.get(c) ?? ""}|${old.toLowerCase()}`);

/** Does a typed text (lower case) occur in an older name of this species? */
export function matchesOldName(common: string, q: string): boolean {
  return OTHER_NAMES.get(common)?.includes(q) ?? false;
}

/** Plain-text label, Latin first: "Malacopteron magnirostre (Moustached Babbler)". */
export function speciesText(value: string): string {
  const sci = scientific(value);
  return sci ? `${sci} (${sumatran(value)})` : value;
}
