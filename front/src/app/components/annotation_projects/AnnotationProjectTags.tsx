/* RIMBA: the project's Label page. Labels are grouped by kind (species,
 * answer, reason, true species) with how often each is used, and a plain
 * "add a label" panel replaces the key:value + Shift+Enter search box. */
import classNames from "classnames";
import { useMemo, useState } from "react";
import toast from "react-hot-toast";

import useAnnotationProject from "@/app/hooks/api/useAnnotationProject";
import useTags from "@/app/hooks/api/useTags";

import api from "@/app/api";

import {
  AddIcon,
  CheckIcon,
  CloseIcon,
  TagsIcon,
} from "@/lib/components/icons";
import Input from "@/lib/components/inputs/Input";

import usePagedQuery from "@/lib/hooks/utils/usePagedQuery";

import { num, t, tagKey, tagValue } from "@/lib/i18n";
import {
  WAY_CANGUK,
  commonFromScientific,
  scientific,
  sumatran,
} from "@/lib/species_names";
import type { AnnotationProject, Tag } from "@/lib/types";
import { getTagKey } from "@/lib/utils/tags";

const SPECIES = "species";

/* What each kind of label does in RIMBA, in the order shown. */
const KINDS: { key: string; note: string; auto?: boolean }[] = [
  {
    key: SPECIES,
    note: "Spesies yang ditanyakan. Juga muncul sebagai pilihan cepat saat anotator menjawab Tidak dan memilih spesies yang sebenarnya terdengar.",
  },
  {
    key: "jawaban",
    note: "Diisi otomatis dari tombol Ya / Tidak / Tidak yakin.",
    auto: true,
  },
  {
    key: "spesies_benar",
    note: "Diisi otomatis: spesies yang menurut anotator sebenarnya terdengar.",
    auto: true,
  },
  {
    key: "alasan",
    note: "Diisi otomatis: alasan anotator memilih Tidak yakin.",
    auto: true,
  },
];

const DOT: Record<string, string> = {
  species: "bg-emerald-500",
  jawaban: "bg-sky-500",
  spesies_benar: "bg-violet-500",
  alasan: "bg-amber-500",
};

type Row = { tag: Tag; clips: number; boxes: number; inProject: boolean };

export default function AnnotationProjectTags({
  annotationProject,
}: {
  annotationProject: AnnotationProject;
}) {
  const { data, addTag, removeTag } = useAnnotationProject({
    uuid: annotationProject.uuid,
    annotationProject,
  });
  const project = data ?? annotationProject;
  const projectTags = useMemo(() => project.tags ?? [], [project.tags]);

  const filter = useMemo(
    () => ({ annotation_project: annotationProject }),
    [annotationProject],
  );
  const { items: clipCounts } = usePagedQuery({
    name: "clip_annotation_tags",
    queryFn: api.tags.getClipAnnotationCounts,
    pageSize: -1,
    filter,
  });
  const { items: boxCounts } = usePagedQuery({
    name: "sound_event_annotation_tags",
    queryFn: api.tags.getSoundEventAnnotationCounts,
    pageSize: -1,
    filter,
  });

  // every label of the project plus every label used in its answers
  const rows = useMemo(() => {
    const m = new Map<string, Row>();
    const row = (tag: Tag) => {
      const k = getTagKey(tag);
      if (!m.has(k)) m.set(k, { tag, clips: 0, boxes: 0, inProject: false });
      return m.get(k)!;
    };
    for (const tag of projectTags) row(tag).inProject = true;
    for (const c of clipCounts) row(c.tag).clips += c.count;
    for (const c of boxCounts) row(c.tag).boxes += c.count;
    return Array.from(m.values());
  }, [projectTags, clipCounts, boxCounts]);

  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (r: Row) =>
      !q ||
      r.tag.value.toLowerCase().includes(q) ||
      tagValue(r.tag.value).toLowerCase().includes(q) ||
      (scientific(r.tag.value) ?? "").toLowerCase().includes(q);
    const keys = [
      ...KINDS.map((k) => k.key),
      ...Array.from(new Set(rows.map((r) => r.tag.key))).filter(
        (k) => !KINDS.some((x) => x.key === k),
      ),
    ];
    return keys
      .map((key) => ({
        key,
        kind: KINDS.find((k) => k.key === key),
        rows: rows
          .filter((r) => r.tag.key === key && match(r))
          .sort(
            (a, b) =>
              b.clips + b.boxes - (a.clips + a.boxes) ||
              a.tag.value.localeCompare(b.tag.value),
          ),
      }))
      .filter((g) => g.rows.length > 0 || (g.key === SPECIES && !q));
  }, [rows, query]);

  const add = async (tag: Tag) => {
    // a new label must exist before it can join the project
    await api.tags.create(tag).catch(() => undefined);
    addTag.mutate(tag, {
      onSuccess: () =>
        toast.success(t("Label {v} ditambahkan.", { v: tagValue(tag.value) })),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="inline-flex items-center gap-2 text-2xl font-bold text-stone-900 dark:text-stone-100">
          <TagsIcon className="h-6 w-6" />
          {t("Label proyek")}
        </h2>
        <p className="max-w-prose text-sm text-stone-600 dark:text-stone-400">
          {t(
            "Label adalah nama yang menempel pada jawaban. Yang perlu Anda atur hanya label spesies; label jawaban, spesies benar, dan alasan dibuat otomatis dari jawaban anotator.",
          )}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="order-2 flex flex-col gap-4 lg:order-1">
          {rows.length > 8 && (
            <Input
              placeholder={t("Cari label di proyek ini…")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          {groups.map((g) => (
            <Group
              key={g.key}
              kindKey={g.key}
              note={g.kind?.note}
              auto={g.kind?.auto}
              rows={g.rows}
              onRemove={(tag) =>
                removeTag.mutate(tag, {
                  onSuccess: () =>
                    toast.success(
                      t("Label {v} dilepas dari proyek.", {
                        v: tagValue(tag.value),
                      }),
                    ),
                })
              }
              onAdd={add}
            />
          ))}
          {groups.length === 0 && (
            <p className="text-sm text-stone-500 dark:text-stone-400">
              {t("Label tidak ditemukan")}
            </p>
          )}
        </div>
        <div className="order-1 lg:sticky lg:top-24 lg:order-2">
          <AddPanel projectTags={projectTags} onAdd={add} />
        </div>
      </div>
    </div>
  );
}

function Group({
  kindKey,
  note,
  auto,
  rows,
  onRemove,
  onAdd,
}: {
  kindKey: string;
  note?: string;
  auto?: boolean;
  rows: Row[];
  onRemove: (tag: Tag) => void;
  onAdd: (tag: Tag) => void;
}) {
  return (
    <section className="rounded-2xl bg-white shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-700">
      <header className="flex flex-col gap-0.5 border-b border-stone-100 px-4 py-3 dark:border-stone-800">
        <div className="flex items-center gap-2">
          <span
            className={classNames(
              "h-2.5 w-2.5 rounded-full",
              DOT[kindKey] ?? "bg-stone-400",
            )}
          />
          <h3 className="font-semibold capitalize text-stone-900 dark:text-stone-100">
            {tagKey(kindKey)}
          </h3>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-medium tabular-nums text-stone-600 dark:bg-stone-800 dark:text-stone-300">
            {num(rows.length)}
          </span>
          {auto && (
            <span className="ml-auto rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800 ring-1 ring-inset ring-sky-200 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-400/30">
              {t("otomatis")}
            </span>
          )}
        </div>
        {note && (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {t(note)}
          </p>
        )}
      </header>
      {rows.length === 0 ? (
        <p className="px-4 py-4 text-sm text-stone-500 dark:text-stone-400">
          {t("Belum ada. Tambahkan lewat panel Tambah label.")}
        </p>
      ) : (
        <ul className="divide-y divide-stone-100 dark:divide-stone-800">
          {rows.map((r) => (
            <LabelRow
              key={getTagKey(r.tag)}
              row={r}
              auto={auto}
              onRemove={onRemove}
              onAdd={onAdd}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function LabelRow({
  row: r,
  auto = false,
  onRemove,
  onAdd,
}: {
  row: Row;
  auto?: boolean;
  onRemove: (tag: Tag) => void;
  onAdd: (tag: Tag) => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const sci = r.tag.key === SPECIES ? scientific(r.tag.value) : undefined;
  const used = r.clips + r.boxes;
  return (
    <li className="flex min-h-[3rem] items-center gap-3 px-4 py-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium text-stone-900 dark:text-stone-100">
          {tagValue(r.tag.value)}
        </span>
        {sci && (
          <span className="text-xs italic text-stone-500 dark:text-stone-400">
            {sci}
          </span>
        )}
      </div>
      <span className="shrink-0 text-right text-sm tabular-nums text-stone-600 dark:text-stone-400">
        {used === 0
          ? t("belum dipakai")
          : r.boxes > 0 && r.clips === 0
            ? r.boxes === 1
              ? t("1 kotak")
              : t("{n} kotak", { n: num(r.boxes) })
            : r.clips === 1
              ? t("1 klip")
              : t("{n} klip", { n: num(r.clips) })}
      </span>
      {auto ? null : !r.inProject ? (
        <button
          type="button"
          onClick={() => onAdd(r.tag)}
          title={t(
            "Dipakai di jawaban tapi belum ada di daftar label proyek. Klik untuk menambahkannya.",
          )}
          className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-50 dark:text-emerald-300 dark:ring-emerald-400/30 dark:hover:bg-emerald-400/10"
        >
          {t("+ ke proyek")}
        </button>
      ) : confirm ? (
        <span className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onRemove(r.tag)}
            className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-semibold text-white hover:bg-rose-700"
          >
            {t("Lepas")}
          </button>
          <button
            type="button"
            onClick={() => setConfirm(false)}
            className="rounded-lg px-2 py-1 text-xs text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
          >
            {t("Batal")}
          </button>
        </span>
      ) : (
        <button
          type="button"
          onClick={() => setConfirm(true)}
          title={t(
            "Lepas dari proyek. Jawaban yang sudah memakai label ini tidak terhapus.",
          )}
          aria-label={t("Lepas dari proyek")}
          className="shrink-0 rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-400/10 dark:hover:text-rose-300"
        >
          <CloseIcon className="h-4 w-4" />
        </button>
      )}
    </li>
  );
}

function AddPanel({
  projectTags,
  onAdd,
}: {
  projectTags: Tag[];
  onAdd: (tag: Tag) => void;
}) {
  const [kind, setKind] = useState<"species" | "other">("species");
  const [key, setKey] = useState("");
  const [q, setQ] = useState("");
  const tagKeyNow = kind === "species" ? SPECIES : key.trim();
  const has = useMemo(
    () => new Set(projectTags.map((t) => getTagKey(t))),
    [projectTags],
  );

  // must be the same object between renders: useFilter resets its state
  // whenever its defaults change, and a fresh literal here re-rendered the
  // page without end, so the project tabs could not navigate away
  const tagFilter = useMemo(
    () => ({ key: tagKeyNow || undefined }),
    [tagKeyNow],
  );
  const { items: serverTags, filter } = useTags({
    filter: tagFilter,
    pageSize: 20,
    enabled: tagKeyNow.length > 0,
  });

  const suggestions = useMemo(() => {
    const s = q.trim().toLowerCase();
    const values = new Set<string>();
    for (const tag of serverTags)
      if (tag.key === tagKeyNow) values.add(tag.value);
    if (kind === "species")
      for (const v of WAY_CANGUK)
        if (
          !s ||
          v.toLowerCase().includes(s) ||
          (scientific(v) ?? "").toLowerCase().includes(s)
        )
          values.add(v);
    return Array.from(values)
      .filter(
        (v) =>
          !s ||
          v.toLowerCase().includes(s) ||
          (scientific(v) ?? "").toLowerCase().includes(s),
      )
      .slice(0, 8);
  }, [serverTags, q, kind, tagKeyNow]);

  // the exact value that "add as new" would save
  const typed =
    kind === "species"
      ? (commonFromScientific(q) ?? sumatran(q.trim()))
      : q.trim();
  const canNew =
    typed.length > 0 &&
    tagKeyNow.length > 0 &&
    !suggestions.some((v) => v.toLowerCase() === typed.toLowerCase());

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-700">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200">
          <AddIcon className="h-5 w-5" />
        </span>
        <h3 className="font-semibold text-stone-900 dark:text-stone-100">
          {t("Tambah label")}
        </h3>
      </div>
      <div className="grid grid-cols-2 rounded-xl bg-stone-100 p-1 text-sm dark:bg-stone-800">
        {(
          [
            ["species", t("Spesies")],
            ["other", t("Jenis lain")],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={classNames(
              "rounded-lg px-3 py-1.5 font-medium",
              kind === k
                ? "bg-white text-stone-900 shadow-sm dark:bg-stone-700 dark:text-stone-100"
                : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-200",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {kind === "other" && (
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
            {t("Nama jenis")}
          </span>
          <Input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={t("contoh: kualitas")}
          />
        </label>
      )}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
          {kind === "species" ? t("Nama spesies") : t("Nama label")}
        </span>
        <Input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            filter.update({ search: e.target.value || undefined });
          }}
          placeholder={
            kind === "species"
              ? t("Ketik nama Inggris atau Latin…")
              : t("Ketik nama label…")
          }
        />
        {kind === "species" && (
          <span className="text-xs text-stone-500 dark:text-stone-400">
            {t(
              "Saran diambil dari daftar burung Way Canguk (nama eBird). Nama Latin otomatis disimpan sebagai nama Inggrisnya.",
            )}
          </span>
        )}
      </label>
      {tagKeyNow.length > 0 && q.trim().length > 0 && (
        <ul className="-mx-1 flex flex-col">
          {suggestions.map((v) => {
            const tag = { key: tagKeyNow, value: v };
            const inProject = has.has(getTagKey(tag));
            const sci = kind === "species" ? scientific(v) : undefined;
            return (
              <li key={v}>
                <button
                  type="button"
                  disabled={inProject}
                  onClick={() => onAdd(tag)}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-stone-100 disabled:cursor-default disabled:hover:bg-transparent dark:hover:bg-stone-800"
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-stone-900 dark:text-stone-100">
                      {tagValue(v)}
                    </span>
                    {sci && (
                      <span className="truncate text-xs italic text-stone-500 dark:text-stone-400">
                        {sci}
                      </span>
                    )}
                  </span>
                  {inProject ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-emerald-700 dark:text-emerald-300">
                      <CheckIcon className="h-4 w-4" />
                      {t("sudah ada")}
                    </span>
                  ) : (
                    <span className="shrink-0 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      {t("Tambah")}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {canNew && (
            <li>
              <button
                type="button"
                onClick={() => {
                  onAdd({ key: tagKeyNow, value: typed });
                  setQ("");
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-lg border border-dashed border-emerald-300 px-2 py-2 text-left text-sm text-emerald-800 hover:bg-emerald-50 dark:border-emerald-400/40 dark:text-emerald-200 dark:hover:bg-emerald-400/10"
              >
                <AddIcon className="h-4 w-4 shrink-0" />
                <span className="min-w-0">
                  {suggestions.length > 0
                    ? t("Tetap buat label baru")
                    : t("Buat label baru")}{" "}
                  <span className="font-semibold">{typed}</span>
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </section>
  );
}
