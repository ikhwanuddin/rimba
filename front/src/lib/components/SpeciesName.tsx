/* RIMBA: a species label shown Latin first, as WCS asked: "Malacopteron
 * magnirostre (Moustached Babbler)", the scientific name in italics. Values that
 * are not species (fixed choices such as "bukan burung") are shown as they are. */
import { tagValue } from "@/lib/i18n";
import { scientific, sumatran } from "@/lib/species_names";

export default function SpeciesName({ value }: { value: string }) {
  const sci = scientific(value);
  if (!sci) return <>{tagValue(value)}</>;
  return (
    <>
      <i>{sci}</i>{" "}
      <span className="font-normal opacity-80">({sumatran(value)})</span>
    </>
  );
}
