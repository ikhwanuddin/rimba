import type { ReactNode } from "react";

import FilterBar from "@/lib/components/filters/FilterBar";
import FilterMenu from "@/lib/components/filters/FilterMenu";
import recordingFilterDefs from "@/lib/components/filters/recordings";
import * as icons from "@/lib/components/icons";
import * as inputs from "@/lib/components/inputs";
import * as ui from "@/lib/components/ui";

import { localized, num, t } from "@/lib/i18n";
import type * as types from "@/lib/types";

export default function AnnotationProjectTasks(props: {
  dataset?: types.Dataset;
  isLoading: boolean;
  numSelectedRecordings?: number;
  numSelectedClips?: number;
  recordingFilter: types.RecordingFilter;
  fixedFilterFields: (keyof types.RecordingFilter)[];
  subsampleRecordings?: boolean;
  maxRecordings?: number;
  shouldClip?: boolean;
  clipLength?: number;
  clipOverlap?: number;
  subsampleClip?: boolean;
  maxClipsPerRecording?: number;
  onSetFilterField?: <T extends keyof types.RecordingFilter>(
    field: T,
    value: types.RecordingFilter[T],
  ) => void;
  onToggleSubsample?: (subsample: boolean) => void;
  onSetMaxRecordings?: (maxRecordings: number) => void;
  onAddTasks?: () => void;
  onToggleClip?: (clip: boolean) => void;
  onSetClipLength?: (clipLength: number) => void;
  onSetClipOverlap?: (clipOverlap: number) => void;
  onSetClipSubsample?: (subsample: boolean) => void;
  onSetMaxClips?: (maxClips: number) => void;
  DatasetSearch: JSX.Element;
}) {
  const ready = props.dataset != null;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <ui.H2 className="inline-flex gap-2 items-center">
          <icons.TasksIcon className="inline-block w-6 h-6" />
          {t("Tambah klip")}
        </ui.H2>
        <p className="max-w-prose text-sm text-stone-500 dark:text-stone-400">
          {t(
            "Klip adalah potongan pendek rekaman yang dinilai anotator. Di sini berkas audio dari satu kumpulan rekaman dipotong jadi klip dan dimasukkan ke antrean proyek ini dalam tiga langkah.",
          )}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6 min-w-0">
          <Step n={1} title={t("Pilih kumpulan rekaman")} done={ready}>
            <p className="text-sm text-stone-500 dark:text-stone-400">
              {t(
                "Kumpulan rekaman = folder audio yang sudah didaftarkan di Kelola → Rekaman audio. Klik salah satu.",
              )}
            </p>
            {props.DatasetSearch}
          </Step>
          <Step n={2} title={t("Pilih berkas (opsional)")} disabled={!ready}>
            <SelectRecordings
              subsample={props.subsampleRecordings}
              maxRecordings={props.maxRecordings}
              filter={props.recordingFilter}
              fixedFilterFields={props.fixedFilterFields}
              onSetFilterField={props.onSetFilterField}
              onSetMaxRecordings={props.onSetMaxRecordings}
              onToggleSubsample={props.onToggleSubsample}
            />
          </Step>
          <Step n={3} title={t("Atur pemotongan klip")} disabled={!ready}>
            <ExtractClips
              shouldClip={props.shouldClip}
              clipLength={props.clipLength}
              clipOverlap={props.clipOverlap}
              subsampleClip={props.subsampleClip}
              maxClipsPerRecording={props.maxClipsPerRecording}
              onToggleClip={props.onToggleClip}
              onSetClipLength={props.onSetClipLength}
              onSetClipOverlap={props.onSetClipOverlap}
              onSetClipSubsample={props.onSetClipSubsample}
              onSetMaxClips={props.onSetMaxClips}
            />
          </Step>
        </div>
        <div className="min-w-0">
          <div className="sticky top-8">
            <ReviewClips
              isLoading={props.isLoading}
              dataset={props.dataset}
              numClips={props.numSelectedClips}
              numRecordings={props.numSelectedRecordings}
              onAdd={props.onAddTasks}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* RIMBA: numbered step card; later steps stay visible but dimmed until a
 * collection is picked, so the whole flow is clear from the start. */
function Step({
  n,
  title,
  done = false,
  disabled = false,
  children,
}: {
  n: number;
  title: string;
  done?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      // React 18 passes inert through only as a string attribute
      {...((disabled ? { inert: "" } : {}) as Record<string, string>)}
      className={`flex flex-col gap-4 p-5 bg-white rounded-2xl border shadow-sm border-stone-200 dark:border-stone-700 dark:bg-stone-800 ${
        disabled ? "opacity-50 pointer-events-none select-none" : ""
      }`}
    >
      <div className="flex gap-3 items-center">
        <span
          className={`grid place-items-center w-7 h-7 text-sm font-bold rounded-full shrink-0 ${
            done
              ? "bg-emerald-600 text-white"
              : "bg-stone-100 text-stone-700 dark:bg-stone-700 dark:text-stone-200"
          }`}
        >
          {done ? <icons.CheckIcon className="w-4 h-4 stroke-2" /> : n}
        </span>
        <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
          {title}
        </h3>
      </div>
      {children}
    </section>
  );
}

function SelectRecordings({
  subsample = false,
  maxRecordings,
  filter,
  fixedFilterFields,
  onSetFilterField,
  onToggleSubsample,
  onSetMaxRecordings,
}: {
  subsample?: boolean;
  maxRecordings?: number;
  filter?: types.RecordingFilter;
  fixedFilterFields?: (keyof types.RecordingFilter)[];
  onSetFilterField?: <T extends keyof types.RecordingFilter>(
    field: T,
    value: types.RecordingFilter[T],
  ) => void;
  onToggleSubsample?: (subsample: boolean) => void;
  onSetMaxRecordings?: (maxRecordings: number) => void;
}) {
  return (
    <>
      <p className="-mt-2 text-sm text-stone-500 dark:text-stone-400">
        {t(
          "Lewati langkah ini untuk memakai semua berkas. Saringan dan batas jumlah hanya perlu kalau ingin sebagian.",
        )}
      </p>
      <div className="flex flex-col gap-4">
        <inputs.Group
          name="recording-filter"
          label={t("Saring berkas")}
          help={t("Ambil sebagian berkas lewat saringan.")}
        >
          <div className="flex flex-row gap-2 items-center">
            <div className="grow">
              <FilterBar
                showIfEmpty
                filter={filter}
                fixedFilterFields={fixedFilterFields}
                filterDef={recordingFilterDefs}
              />
            </div>
            <FilterMenu
              onSetFilterField={onSetFilterField}
              filterDef={recordingFilterDefs}
              mode="text"
              button={
                <>
                  {t("Tambah saringan")}{" "}
                  <icons.FilterIcon className="inline-block w-4 h-4 stroke-2" />
                </>
              }
            />
          </div>
        </inputs.Group>
        <inputs.Group
          name="subsample"
          label={t("Ambil sebagian berkas")}
          help={t("Batas jumlah berkas; diambil acak, semua kalau kosong.")}
        >
          <div className="inline-flex gap-3 items-center w-full">
            <inputs.Toggle
              isSelected={subsample}
              onChange={onToggleSubsample}
            />
            <inputs.Input
              className="grow"
              type="number"
              placeholder={t("Maksimum jumlah berkas")}
              value={subsample ? maxRecordings : undefined}
              onChange={(event) =>
                onSetMaxRecordings?.(parseInt(event.target.value))
              }
              required={subsample}
              disabled={!subsample}
            />
          </div>
        </inputs.Group>
      </div>
    </>
  );
}

function ExtractClips({
  shouldClip = true,
  clipLength = 3,
  clipOverlap = 0,
  subsampleClip = false,
  maxClipsPerRecording = 3,
  onToggleClip,
  onSetClipLength,
  onSetClipOverlap,
  onSetClipSubsample,
  onSetMaxClips,
}: {
  shouldClip?: boolean;
  clipLength?: number;
  clipOverlap?: number;
  subsampleClip?: boolean;
  maxClipsPerRecording?: number;
  onToggleClip?: (clip: boolean) => void;
  onSetClipLength?: (clipLength: number) => void;
  onSetClipOverlap?: (clipOverlap: number) => void;
  onSetClipSubsample?: (subsample: boolean) => void;
  onSetMaxClips?: (maxClips: number) => void;
}) {
  return (
    <>
      <ClipPreview
        shouldClip={shouldClip}
        clipLength={clipLength}
        clipOverlap={clipOverlap}
      />
      <inputs.Group
        name="clip"
        label={t("Potong jadi klip")}
        help={t(
          "Nyalakan untuk memotong berkas jadi klip pendek; matikan untuk memakai seluruh berkas sebagai satu klip.",
        )}
      >
        <inputs.Toggle isSelected={shouldClip} onChange={onToggleClip} />
      </inputs.Group>
      {shouldClip && (
        <>
          <inputs.Group
            name="clipLength"
            label={t("Panjang klip")}
            help={t("Panjang tiap klip, dalam detik.")}
          >
            <inputs.Input
              type="number"
              value={clipLength}
              onChange={(e) => onSetClipLength?.(e.target.valueAsNumber)}
              required
              step={0.1}
            />
          </inputs.Group>
          <inputs.Group
            name="overlap"
            label={t("Tumpang tindih")}
            help={t("Tumpang tindih antar klip, dalam detik.")}
          >
            <inputs.Input
              type="number"
              value={clipOverlap}
              onChange={(e) => onSetClipOverlap?.(e.target.valueAsNumber)}
              required
            />
          </inputs.Group>
          <inputs.Group
            name="subsample"
            label={t("Ambil sebagian klip")}
            help={t("Batas klip per berkas; diambil acak, semua kalau kosong.")}
          >
            <div className="inline-flex gap-3 items-center w-full">
              <inputs.Toggle
                isSelected={subsampleClip}
                onChange={onSetClipSubsample}
              />
              <inputs.Input
                className="grow"
                type="number"
                placeholder={t("Maksimum klip per berkas")}
                value={subsampleClip ? maxClipsPerRecording : undefined}
                onChange={(e) => onSetMaxClips?.(e.target.valueAsNumber)}
                required={subsampleClip}
                disabled={!subsampleClip}
              />
            </div>
          </inputs.Group>
        </>
      )}
    </>
  );
}

/* RIMBA: how one 60 s file would be cut with the current settings. */
function ClipPreview({
  shouldClip,
  clipLength,
  clipOverlap,
}: {
  shouldClip: boolean;
  clipLength: number;
  clipOverlap: number;
}) {
  const SPAN = 60;
  const step = clipLength - clipOverlap;
  const valid = shouldClip && clipLength > 0 && step > 0;
  const starts: number[] = [];
  if (valid)
    for (let s = 0; s + 1e-9 < SPAN && starts.length < 200; s += step)
      starts.push(s);
  return (
    <div className="flex flex-col gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-900/50">
      <span className="text-xs font-semibold tracking-wide uppercase text-stone-500 dark:text-stone-400">
        {t("Contoh: berkas 60 detik")}
      </span>
      <div className="relative h-8 rounded-md bg-stone-200 dark:bg-stone-700">
        {!shouldClip ? (
          <div className="absolute inset-0 rounded-md bg-emerald-500/70" />
        ) : (
          starts.map((s, i) => (
            <div
              key={i}
              className={`absolute rounded-sm border ${
                i % 2
                  ? "top-4 bottom-0.5 bg-sky-500/60 border-sky-600/60"
                  : "top-0.5 bottom-4 bg-emerald-500/70 border-emerald-600/60"
              }`}
              style={{
                left: `${(100 * s) / SPAN}%`,
                width: `${(100 * Math.min(clipLength, SPAN - s)) / SPAN}%`,
              }}
            />
          ))
        )}
      </div>
      <span className="text-sm text-stone-700 dark:text-stone-200">
        {!shouldClip
          ? t("Satu berkas = satu klip utuh.")
          : !valid
            ? t("Panjang klip harus lebih besar dari tumpang tindih.")
            : t("→ {n} klip @ {len} detik", {
                n: num(starts.length),
                len: num(clipLength),
              })}
      </span>
    </div>
  );
}

function ReviewClips({
  isLoading = false,
  numClips = 0,
  numRecordings = 0,
  dataset,
  onAdd,
}: {
  isLoading?: boolean;
  dataset?: types.Dataset;
  numClips?: number;
  numRecordings?: number;
  onAdd?: () => void;
}) {
  return (
    <section className="flex flex-col gap-4 p-5 bg-white rounded-2xl border shadow-sm border-stone-200 dark:border-stone-700 dark:bg-stone-800">
      <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
        {t("Ringkasan")}
      </h3>
      {dataset == null ? (
        <p className="text-sm text-stone-500 dark:text-stone-400">
          {t("Mulai dari langkah 1: pilih kumpulan rekaman.")}
        </p>
      ) : isLoading ? (
        <ui.Loading />
      ) : (
        <>
          <div className="flex flex-col items-center py-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/10">
            <span className="text-4xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              {num(numClips)}
            </span>
            <span className="text-sm text-emerald-800 dark:text-emerald-200">
              {t("klip akan ditambahkan")}
            </span>
          </div>
          <dl className="text-sm divide-y divide-stone-100 dark:divide-stone-700">
            <div className="flex gap-3 justify-between py-2">
              <dt className="text-stone-500 dark:text-stone-400">
                {t("Sumber")}
              </dt>
              <dd className="font-medium text-right break-words min-w-0 text-stone-900 dark:text-stone-100">
                {localized(dataset.name)}
              </dd>
            </div>
            <div className="flex gap-3 justify-between py-2">
              <dt className="text-stone-500 dark:text-stone-400">
                {t("Berkas terpilih")}
              </dt>
              <dd className="font-medium tabular-nums text-stone-900 dark:text-stone-100">
                {num(numRecordings)}
              </dd>
            </div>
          </dl>
          <ui.Button onClick={onAdd} disabled={numClips === 0}>
            {numClips === 0
              ? t("Belum ada klip")
              : t("Tambahkan {n} klip ke proyek", { n: num(numClips) })}
          </ui.Button>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {t(
              "Klip yang sudah ada di proyek tidak dimasukkan dua kali. Klip baru langsung masuk antrean anotator.",
            )}
          </p>
        </>
      )}
    </section>
  );
}
