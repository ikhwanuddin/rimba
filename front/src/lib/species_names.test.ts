import {
  WAY_CANGUK,
  commonFromScientific,
  matchesOldName,
  scientific,
  speciesText,
  sumatran,
} from "@/lib/species_names";

describe("species names (Sumatran taxonomy)", () => {
  test("old BirdNET parent label shows the Sumatran species", () => {
    expect(sumatran("Black-capped Babbler")).toBe(
      "Malayan Black-capped Babbler",
    );
    expect(scientific("Black-capped Babbler")).toBe(
      "Pellorneum nigrocapitatum",
    );
    expect(speciesText("Black-capped Babbler")).toBe(
      "Pellorneum nigrocapitatum (Malayan Black-capped Babbler)",
    );
    expect(scientific("Chestnut-backed Scimitar-Babbler")).toBe(
      "Pomatorhinus bornensis",
    );
  });

  test("stage 2 species have current eBird Latin names", () => {
    expect(scientific("Spectacled Bulbul")).toBe("Rubigula erythropthalmos");
    expect(scientific("Sunda Scimitar-Babbler")).toBe("Pomatorhinus bornensis");
    expect(scientific("Moustached Babbler")).toBe("Malacopteron magnirostre");
  });

  test("typed Latin name saves the Way Canguk name", () => {
    expect(commonFromScientific("pellorneum nigrocapitatum")).toBe(
      "Malayan Black-capped Babbler",
    );
    expect(commonFromScientific("Malacopteron magnirostre")).toBe(
      "Moustached Babbler",
    );
  });

  test("suggestion list has no pre-split names or PDF text", () => {
    expect(WAY_CANGUK).toContain("Malayan Black-capped Babbler");
    expect(WAY_CANGUK).not.toContain("Black-capped Babbler");
    expect(WAY_CANGUK.every((s) => /^[A-Z][A-Za-z'’ -]+$/.test(s))).toBe(true);
  });

  test("one name per species: the suggestions use the project labels' spelling", () => {
    for (const s of [
      "Great Argus",
      "Moustached Babbler",
      "Chestnut-winged Babbler",
      "Malayan Banded-Pitta",
      "Malayan Black-capped Babbler",
      "Pin-striped Tit-Babbler",
      "Spectacled Bulbul",
      "Sunda Scimitar-Babbler",
    ]) {
      expect(WAY_CANGUK).toContain(s);
      expect(sumatran(s)).toBe(s);
    }
    expect(sumatran("Malayan Banded Pitta")).toBe("Malayan Banded-Pitta");
    expect(WAY_CANGUK).not.toContain("Pin-striped Tit Babbler");
    const latin = WAY_CANGUK.map((s) => scientific(s));
    expect(latin).not.toContain(undefined);
    expect(new Set(latin).size).toBe(WAY_CANGUK.length);
    expect(WAY_CANGUK.every((s) => sumatran(s) === s)).toBe(true);
  });

  test("old and IOC Latin names lead to the current species", () => {
    expect(commonFromScientific("Ixodia erythropthalmos")).toBe(
      "Spectacled Bulbul",
    );
    expect(commonFromScientific("euptilotus eutilotus")).toBe(
      commonFromScientific("Microtarsus eutilotus"),
    );
    expect(commonFromScientific("Nectarinia jugularis")).toBe("Ornate Sunbird");
    expect(matchesOldName("Spectacled Bulbul", "ixodia")).toBe(true);
    expect(matchesOldName("Great Argus", "ixodia")).toBe(false);
  });

  test("non-species values have no Latin name", () => {
    expect(scientific("bukan burung")).toBeUndefined();
    expect(speciesText("tidak dikenal")).toBe("tidak dikenal");
  });
});
