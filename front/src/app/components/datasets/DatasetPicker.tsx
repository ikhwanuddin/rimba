/* RIMBA: pick the source recordings from a visible list (the old empty
 * search box gave no hint of what to type). */
import Link from "next/link";
import { useMemo, useState } from "react";

import useDatasets from "@/app/hooks/api/useDatasets";

import { CheckIcon, DatasetIcon } from "@/lib/components/icons";
import Loading from "@/lib/components/ui/Loading";

import { localized, num, t } from "@/lib/i18n";
import type { Dataset } from "@/lib/types";

const NO_FILTER = {};

export default function DatasetPicker({
  selected,
  onSelect,
}: {
  selected?: Dataset | null;
  onSelect?: (dataset: Dataset) => void;
}) {
  const { items, isLoading } = useDatasets({
    pageSize: 200,
    filter: NO_FILTER,
  });
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((d) =>
      `${d.name} ${d.description ?? ""}`.toLowerCase().includes(q),
    );
  }, [items, query]);

  if (isLoading) return <Loading />;

  if (items.length === 0)
    return (
      <div className="flex flex-col gap-2 items-start p-4 rounded-xl border border-dashed border-stone-300 dark:border-stone-600">
        <p className="text-sm text-stone-600 dark:text-stone-300">
          {t(
            "Belum ada kumpulan rekaman. Daftarkan dulu folder audio di Kelola → Rekaman audio, lalu kembali ke sini.",
          )}
        </p>
        <Link
          href="/datasets/"
          className="text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-300"
        >
          {t("Buka Rekaman audio →")}
        </Link>
      </div>
    );

  return (
    <div className="flex flex-col gap-2">
      {items.length > 6 && (
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Cari nama kumpulan rekaman…")}
          className="py-2 px-3 w-full text-sm bg-white rounded-lg border border-stone-300 text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 dark:bg-stone-900 dark:border-stone-600 dark:text-stone-100"
        />
      )}
      <ul
        role="radiogroup"
        aria-label={t("Kumpulan rekaman")}
        className="grid overflow-y-auto gap-2 max-h-80 sm:grid-cols-2"
      >
        {shown.map((d) => {
          const on = selected?.uuid === d.uuid;
          return (
            <li key={d.uuid}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onSelect?.(d)}
                className={`flex gap-3 items-start p-3 w-full text-left rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${
                  on
                    ? "border-emerald-600 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/10"
                    : "border-stone-200 bg-white hover:border-stone-400 dark:border-stone-700 dark:bg-stone-900 dark:hover:border-stone-500"
                }`}
              >
                <span
                  className={`grid place-items-center w-8 h-8 rounded-lg shrink-0 ${
                    on
                      ? "bg-emerald-600 text-white"
                      : "bg-stone-100 text-stone-500 dark:bg-stone-800 dark:text-stone-400"
                  }`}
                >
                  {on ? (
                    <CheckIcon className="w-4 h-4 stroke-2" />
                  ) : (
                    <DatasetIcon className="w-4 h-4" />
                  )}
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="font-semibold break-words text-stone-900 dark:text-stone-100">
                    {localized(d.name)}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-stone-400">
                    {t("{n} berkas audio", { n: num(d.recording_count) })}
                  </span>
                  {d.description && (
                    <span className="mt-0.5 text-xs line-clamp-2 text-stone-500 dark:text-stone-400">
                      {localized(d.description)}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="text-sm text-stone-500 dark:text-stone-400">
            {t("Tidak ada yang cocok.")}
          </li>
        )}
      </ul>
    </div>
  );
}
