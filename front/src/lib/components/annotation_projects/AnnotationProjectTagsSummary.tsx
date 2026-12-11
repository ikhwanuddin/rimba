/* RIMBA: the Overview's label card. Instead of a long table of coloured
 * chips it shows, per kind of label, how the answers are spread: the
 * Ya / Tidak / Tidak yakin split as one bar, and the top species, true
 * species and reasons as short bars. Managing labels lives on the Label page. */
import classNames from "classnames";
import { useMemo } from "react";

import { TagsIcon } from "@/lib/components/icons";
import Button from "@/lib/components/ui/Button";
import Card from "@/lib/components/ui/Card";
import Empty from "@/lib/components/ui/Empty";
import { H4 } from "@/lib/components/ui/Headings";
import Loading from "@/lib/components/ui/Loading";

import { num, t, tagKey, tagValue } from "@/lib/i18n";
import type * as types from "@/lib/types";
import { type Color, getTagKey } from "@/lib/utils/tags";

const _emptyList: types.TagCount[] = [];

type TagRow = {
  tag: types.Tag;
  clipCount: number;
  soundEventCount: number;
};

const ORDER = ["jawaban", "species", "spesies_benar", "alasan"];
const TOP = 5;

const ANSWER_TONE: Record<string, string> = {
  ya: "bg-emerald-500",
  tidak: "bg-rose-500",
  "tidak yakin": "bg-amber-400",
};
const BAR_TONE: Record<string, string> = {
  species: "bg-emerald-500",
  spesies_benar: "bg-violet-500",
  alasan: "bg-amber-400",
};

export default function ProjectTagsSummary({
  annotationProject,
  isLoading = false,
  clipTags = _emptyList,
  soundEventTags = _emptyList,
  onAddTags,
}: {
  annotationProject: types.AnnotationProject;
  isLoading?: boolean;
  clipTags?: types.TagCount[];
  soundEventTags?: types.TagCount[];
  onAddTags?: () => void;
  /** Kept for callers; the rows are not clickable any more. */
  onClickTag?: (tag: types.Tag) => void;
  /** Kept for callers; colours now follow the kind of label. */
  tagColorFn?: (tag: types.Tag) => Color;
}) {
  const projectTags = useMemo(
    () => annotationProject.tags || [],
    [annotationProject.tags],
  );
  const rows = useMemo(
    () => getTagCount({ projectTags, clipTags, soundEventTags }),
    [clipTags, soundEventTags, projectTags],
  );
  const groups = useMemo(() => {
    const keys = Array.from(new Set(rows.map((r) => r.tag.key))).sort(
      (a, b) =>
        (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99) ||
        a.localeCompare(b),
    );
    return keys.map((key) => ({
      key,
      rows: rows
        .filter((r) => r.tag.key === key)
        .map((r) => ({ ...r, n: r.clipCount + r.soundEventCount }))
        .sort((a, b) => b.n - a.n || a.tag.value.localeCompare(b.tag.value)),
    }));
  }, [rows]);

  return (
    <Card>
      <div className="flex flex-row items-center justify-between gap-2">
        <H4 className="inline-flex items-center gap-2">
          <TagsIcon className="inline-block h-5 w-5" />
          {t("Label")}
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium tabular-nums text-stone-600 dark:bg-stone-700 dark:text-stone-300">
            {num(projectTags.length)}
          </span>
        </H4>
        <Button
          mode="text"
          variant="primary"
          padding="px-2 py-1"
          onClick={onAddTags}
        >
          {t("Kelola label →")}
        </Button>
      </div>
      {isLoading ? (
        <Loading />
      ) : rows.length === 0 ? (
        <Empty>{t("Belum ada label di proyek ini.")}</Empty>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map((g) =>
            g.key === "jawaban" ? (
              <AnswerSplit key={g.key} rows={g.rows} />
            ) : (
              <Bars key={g.key} kind={g.key} rows={g.rows} onMore={onAddTags} />
            ),
          )}
        </div>
      )}
    </Card>
  );
}

function GroupTitle({ kind, total }: { kind: string; total?: number }) {
  return (
    <div className="flex items-baseline justify-between text-xs font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
      <span>{tagKey(kind)}</span>
      {total != null && (
        <span className="normal-case tracking-normal">
          {t("{n} jawaban", { n: num(total) })}
        </span>
      )}
    </div>
  );
}

function AnswerSplit({ rows }: { rows: (TagRow & { n: number })[] }) {
  const total = rows.reduce((s, r) => s + r.n, 0);
  return (
    <div className="flex flex-col gap-2">
      <GroupTitle kind="jawaban" total={total} />
      {total === 0 ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {t("Belum ada jawaban.")}
        </p>
      ) : (
        <>
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
            {rows.map((r) =>
              r.n === 0 ? null : (
                <div
                  key={r.tag.value}
                  className={ANSWER_TONE[r.tag.value] ?? "bg-stone-400"}
                  style={{ width: `${(100 * r.n) / total}%` }}
                  title={`${tagValue(r.tag.value)}: ${r.n}`}
                />
              ),
            )}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {rows.map((r) => (
              <span
                key={r.tag.value}
                className="inline-flex items-center gap-1.5"
              >
                <span
                  className={classNames(
                    "h-2.5 w-2.5 rounded-full",
                    ANSWER_TONE[r.tag.value] ?? "bg-stone-400",
                  )}
                />
                <span className="text-stone-700 dark:text-stone-300">
                  {tagValue(r.tag.value)}
                </span>
                <span className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">
                  {num(r.n)}
                </span>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Bars({
  kind,
  rows,
  onMore,
}: {
  kind: string;
  rows: (TagRow & { n: number })[];
  onMore?: () => void;
}) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  const shown = rows.slice(0, TOP);
  const rest = rows.length - shown.length;
  return (
    <div className="flex flex-col gap-1.5">
      <GroupTitle kind={kind} />
      <ul className="flex flex-col gap-1.5">
        {shown.map((r) => (
          <li key={getTagKey(r.tag)}>
            <div className="flex flex-col gap-1 py-0.5 text-sm">
              <div className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-stone-800 dark:text-stone-200">
                  {tagValue(r.tag.value)}
                </span>
                <span className="shrink-0 tabular-nums text-stone-600 dark:text-stone-400">
                  {r.n === 0 ? "–" : num(r.n)}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                <div
                  className={classNames(
                    "h-full rounded-full",
                    BAR_TONE[kind] ?? "bg-stone-400",
                  )}
                  style={{ width: `${(100 * r.n) / max}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <button
          type="button"
          onClick={onMore}
          className="self-start px-2 text-xs font-medium text-emerald-700 hover:underline dark:text-emerald-400"
        >
          {t("+{n} lainnya", { n: num(rest) })}
        </button>
      )}
    </div>
  );
}

function getTagCount({
  projectTags,
  clipTags,
  soundEventTags,
}: {
  projectTags: types.Tag[];
  clipTags: types.TagCount[];
  soundEventTags: types.TagCount[];
}): TagRow[] {
  const mapping: Map<string, TagRow> = new Map();
  const row = (tag: types.Tag) => {
    const key = getTagKey(tag);
    let prev = mapping.get(key);
    if (prev === undefined) {
      prev = { tag, clipCount: 0, soundEventCount: 0 };
      mapping.set(key, prev);
    }
    return prev;
  };
  for (const tag of projectTags) row(tag);
  for (const c of clipTags) row(c.tag).clipCount += c.count;
  for (const c of soundEventTags) row(c.tag).soundEventCount += c.count;
  return Array.from(mapping.values());
}
