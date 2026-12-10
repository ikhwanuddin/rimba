/* RIMBA: Latin names for species labels and the Way Canguk list for the "what did you
 * hear" suggestions. The data lives in species_data.ts, generated from the eBird names
 * recorded in Sumatra by spatial-ecoacoustic-analysis
 * species_lists/scripts/rimba_species_data.py (the old list used Gooddie 2015 names). */
import { SCIENTIFIC, SUMATRA, WAY_CANGUK } from "@/lib/species_data";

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
  return hit && sumatran(hit);
}

/** Plain-text label, Latin first: "Malacopteron magnirostre (Moustached Babbler)". */
export function speciesText(value: string): string {
  const sci = scientific(value);
  return sci ? `${sci} (${sumatran(value)})` : value;
}
