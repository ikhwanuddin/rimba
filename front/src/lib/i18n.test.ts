import { initLang, localized, t, tagKey, tagText, tagValue } from "@/lib/i18n";

async function use(l: "id" | "en") {
  localStorage.setItem("rimba-lang", l);
  await initLang();
}

describe("tag labels follow the interface language", () => {
  test("English", async () => {
    await use("en");
    expect(tagKey("jawaban")).toBe("answer");
    expect(tagValue("tidak yakin")).toBe("not sure");
    expect(tagText({ key: "alasan", value: "samar" })).toBe(
      "reason: faint / distant",
    );
    // unknown labels (species names) are shown as stored
    expect(tagValue("Great Argus")).toBe("Great Argus");
  });

  test("Indonesian", async () => {
    await use("id");
    expect(tagKey("species")).toBe("spesies");
    expect(tagText({ key: "jawaban", value: "ya" })).toBe("jawaban: ya");
    expect(tagValue("spesies lain")).toBe("spesies lain (di luar daftar)");
    expect(tagValue("tidak ada suara")).toBe("tidak ada suara");
  });
});

describe("localized picks one language from a bilingual text", () => {
  test("inline separator for one-line names", async () => {
    await use("en");
    expect(localized("Uji Bagian 2 === EN === Part 2 test")).toBe(
      "Part 2 test",
    );
    await use("id");
    expect(localized("Uji Bagian 2 === EN === Part 2 test")).toBe(
      "Uji Bagian 2",
    );
  });

  test("separator on its own line, and plain text", async () => {
    await use("en");
    expect(localized("Satu\ndua\n=== EN ===\nOne\ntwo")).toBe("One\ntwo");
    expect(localized("Hanya satu bahasa")).toBe("Hanya satu bahasa");
  });
});

describe("admin report texts", () => {
  test("English and Indonesian", async () => {
    await use("en");
    expect(t("Laporan")).toBe("Report");
    expect(
      t("{a} dari {n} klip terjawab di kelas {k}", { a: 3, n: 10, k: "0.45" }),
    ).toBe("3 of 10 clips answered in class 0.45");
    await use("id");
    expect(t("Laporan")).toBe("Laporan");
  });
});
