/* RIMBA: inter-annotator agreement from the repeated clips (GT stage 2,
 * decided by Rifqi 19 Dec 2026: 5% of the clips answered by a second, blind
 * annotator). The original's answer is the one used everywhere else; here the
 * two answers are compared: share agreeing, Cohen's kappa with a bootstrap
 * 95% interval, and Fleiss' kappa as a check because the pair of annotators
 * changes from clip to clip. Two codings: the three answers, and the binary
 * coding of the main analysis (Ya vs not Ya, Not sure counted as wrong). */
import { useMemo } from "react";

import { locale, num, t } from "@/lib/i18n";
import { cohenKappa, fleissKappa, kappaCI } from "@/lib/utils/stats";

export type Pair = [
  string,
  string,
  number | null,
  string,
  string,
  string | null,
  string | null,
];

const ANSWERS = ["ya", "tidak", "tidak yakin"];
const SMALL = 30; // fewer pairs: the interval is wide, flagged as not settled
const binary = (a: string) => (a === "ya" ? "ya" : "bukan ya");
const pct = (x: number) => `${Math.round(100 * x)}%`;
const k2 = (x: number) =>
  x.toLocaleString(locale(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

function KappaCells({ a, b }: { a: string[]; b: string[] }) {
  const k = cohenKappa(a, b);
  const ci = k ? kappaCI(a, b) : null;
  const f = fleissKappa(a, b);
  return (
    <>
      <td className="py-1 text-right">
        {a.length ? pct(a.filter((x, i) => x === b[i]).length / a.length) : "–"}
      </td>
      <td className="py-1 text-right">
        {k ? (
          <>
            {k2(k.kappa)}
            {ci && (
              <span className="text-stone-500 dark:text-stone-400">
                {" "}
                ({k2(ci[0])} – {k2(ci[1])})
              </span>
            )}
          </>
        ) : (
          "–"
        )}
      </td>
      <td className="py-1 text-right">{f ? k2(f.kappa) : "–"}</td>
      <td className="py-1 text-right">
        {num(a.length)}
        {a.length > 0 && a.length < SMALL && (
          <span
            className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-800 dark:bg-amber-900/40 dark:text-amber-200"
            title={t("kurang dari {n} pasang: selangnya masih lebar", {
              n: SMALL,
            })}
          >
            {t("belum mantap")}
          </span>
        )}
      </td>
    </>
  );
}

function Head({ first }: { first: string }) {
  return (
    <thead className="text-stone-500 dark:text-stone-400">
      <tr>
        <th className="py-1 text-left">{first}</th>
        <th className="py-1 text-right">{t("Sepakat")}</th>
        <th className="py-1 text-right">{t("Cohen's κ (95% CI)")}</th>
        <th className="py-1 text-right">{t("Fleiss' κ")}</th>
        <th className="py-1 text-right">{t("Pasang")}</th>
      </tr>
    </thead>
  );
}

const ROW =
  "border-t border-stone-100 text-stone-800 dark:border-stone-700/60 dark:text-stone-200";

export default function Agreement({
  pairs,
  repeats,
}: {
  pairs: Pair[];
  repeats: { total: number; answered: number };
}) {
  const a = useMemo(() => pairs.map((p) => p[3]), [pairs]);
  const b = useMemo(() => pairs.map((p) => p[4]), [pairs]);
  const byPair = useMemo(() => {
    const m = new Map<string, { a: string[]; b: string[] }>();
    for (const p of pairs) {
      const [u1, u2] = [p[5] ?? "?", p[6] ?? "?"];
      // orient each pair by name, so "x vs y" always means the same raters
      const flip = u1 > u2;
      const key = flip ? `${u2} – ${u1}` : `${u1} – ${u2}`;
      const v = m.get(key) ?? { a: [], b: [] };
      v.a.push(flip ? p[4] : p[3]);
      v.b.push(flip ? p[3] : p[4]);
      m.set(key, v);
    }
    return Array.from(m.entries()).sort();
  }, [pairs]);

  if (repeats.total === 0)
    return (
      <p className="text-sm text-stone-500 dark:text-stone-400">
        {t("Proyek ini tidak punya klip ulangan.")}
      </p>
    );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-stone-600 dark:text-stone-300">
        {t(
          "{n} dari {total} klip ulangan sudah dijawab dua kali (klip asli dan ulangannya, oleh dua anotator berbeda).",
          { n: num(pairs.length), total: num(repeats.total) },
        )}
      </p>
      {pairs.length > 0 && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <table className="w-full text-xs tabular-nums">
              <Head first={t("Pengodean")} />
              <tbody>
                <tr className={ROW}>
                  <td className="py-1">
                    {t("3 jawaban (Ya / Tidak / Tidak yakin)")}
                  </td>
                  <KappaCells a={a} b={b} />
                </tr>
                <tr className={ROW}>
                  <td className="py-1">
                    {t("Biner seperti analisis utama (Ya / bukan Ya)")}
                  </td>
                  <KappaCells a={a.map(binary)} b={b.map(binary)} />
                </tr>
              </tbody>
            </table>
            <table className="w-full text-xs tabular-nums">
              <Head first={t("Pasangan anotator (3 jawaban)")} />
              <tbody>
                {byPair.map(([key, v]) => (
                  <tr key={key} className={ROW}>
                    <td className="py-1">{key}</td>
                    <KappaCells a={v.a} b={v.b} />
                  </tr>
                ))}
              </tbody>
            </table>
            <table className="w-full text-xs tabular-nums">
              <Head first={t("Metode (biner)")} />
              <tbody>
                {["mono", "beam"].map((m) => {
                  const sel = pairs.filter((p) => p[1] === m);
                  return (
                    <tr key={m} className={ROW}>
                      <td className="py-1">{m}</td>
                      <KappaCells
                        a={sel.map((p) => binary(p[3]))}
                        b={sel.map((p) => binary(p[4]))}
                      />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Confusion a={a} b={b} />
        </div>
      )}
      <p className="text-xs text-stone-500 dark:text-stone-400">
        {t(
          "Jawaban klip asli yang dipakai di semua angka lain; ulangan hanya untuk kesepakatan dan tidak diadjudikasi. Fleiss' κ dipakai sebagai pembanding karena pasangan penjawab berganti di antara anotator (Cohen's κ mengandaikan dua penilai tetap). CI: bootstrap 2.000 kali.",
        )}
      </p>
    </div>
  );
}

function Confusion({ a, b }: { a: string[]; b: string[] }) {
  const count = (x: string, y: string) =>
    a.filter((v, i) => v === x && b[i] === y).length;
  return (
    <figure className="flex flex-col gap-1">
      <figcaption className="text-sm font-semibold text-stone-800 dark:text-stone-100">
        {t("Jawaban klip asli (baris) × ulangan (kolom)")}
      </figcaption>
      <table className="w-full text-xs tabular-nums">
        <thead className="text-stone-500 dark:text-stone-400">
          <tr>
            <th />
            {ANSWERS.map((y) => (
              <th key={y} className="py-1 text-right">
                {y}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ANSWERS.map((x) => (
            <tr key={x} className={ROW}>
              <th className="py-1 text-left font-normal text-stone-500 dark:text-stone-400">
                {x}
              </th>
              {ANSWERS.map((y) => (
                <td
                  key={y}
                  className={
                    "py-1 text-right " +
                    (x === y
                      ? "font-semibold"
                      : "text-stone-600 dark:text-stone-300")
                  }
                >
                  {num(count(x, y))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
