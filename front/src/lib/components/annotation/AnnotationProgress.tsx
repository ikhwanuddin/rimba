import { FC, FormEvent, type ReactNode, useCallback, useMemo } from "react";
import toast from "react-hot-toast";

import { useFeatureIntro } from "@/app/components/intro/FeatureIntroGate";

import ShortcutHelper from "@/lib/components/ShortcutHelper";
import FilterBar from "@/lib/components/filters/FilterBar";
import taskFilterDefs from "@/lib/components/filters/tasks";
import {
  FilterIcon,
  HelpIcon,
  InfoIcon,
  MapIcon,
  NextIcon,
  PreviousIcon,
  SearchIcon,
} from "@/lib/components/icons";
import Dialog from "@/lib/components/ui/Dialog";
import KeyboardKey from "@/lib/components/ui/KeyboardKey";
import ProgressBar from "@/lib/components/ui/ProgressBar";
import Tooltip from "@/lib/components/ui/Tooltip";

import { num, t } from "@/lib/i18n";
import type {
  AnnotationTask,
  AnnotationTaskFilter,
  Shortcut,
} from "@/lib/types";
import { computeAnnotationTasksProgress } from "@/lib/utils/annotation_tasks";

import AnnotationTaskBulletList from "../annotation_tasks/AnnotationTaskBulletList";
import Search from "../inputs/Search";

const SHORTCUTS: Shortcut[] = [
  {
    label: "Klip sebelumnya",
    shortcut: "p",
    description: "Ke klip sebelumnya. Keadaan klip ini tetap tersimpan.",
  },
  {
    label: "Klip berikutnya",
    shortcut: "n",
    description: "Ke klip berikutnya. Keadaan klip ini tetap tersimpan.",
  },
  {
    label: "Pilih kotak",
    shortcut: "s",
    description: "Mode pilih: klik kotak untuk memilihnya.",
  },
  {
    label: "Tambah kotak",
    shortcut: "a",
    description:
      "Mode gambar kotak: klik di spektrogram untuk membuat kotak baru.",
  },
  {
    label: "Hapus kotak",
    shortcut: "d",
    description: "Mode hapus: klik kotak untuk menghapusnya.",
  },
  {
    label: "Perbesar",
    shortcut: "z",
    description:
      "Mode perbesar: tarik persegi untuk memperbesar bagian spektrogram.",
  },
  {
    label: "Putar/jeda",
    shortcut: "space",
    description: "Putar atau jeda audio",
  },
];

/* RIMBA: one style for the toolbar's quiet buttons (icon + label; the label
 * hides on phones so the bar stays one or two rows). */
const TOOL =
  "gap-1.5 !text-stone-700 hover:!no-underline hover:bg-stone-100 dark:!text-stone-200 dark:hover:bg-stone-800";

function ToolLabel({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <>
      {icon}
      <span className="hidden sm:inline">{text}</span>
    </>
  );
}

function SearchTask({
  onSubmit,
}: {
  onSubmit: (value: string | FormEvent<HTMLInputElement>) => void;
}) {
  return (
    <Dialog
      mode="text"
      variant="secondary"
      padding="px-2.5 py-1.5"
      className={TOOL}
      title={t("Cari klip")}
      label={
        <ToolLabel icon={<SearchIcon className="w-4 h-4" />} text={t("Cari")} />
      }
      width="max-w-prose"
    >
      {() => (
        <div className="flex flex-col gap-2 w-full">
          <p className="text-sm leading-relaxed text-stone-500 dark:text-stone-400">
            {t("Cari klip lewat UUID-nya: tempel lalu tekan Enter.")}
          </p>
          <Search placeholder={t("UUID klip")} onSubmit={onSubmit} />
        </div>
      )}
    </Dialog>
  );
}

/* Position in the list; a click copies the clip ID. */
function Position({
  currentTask,
  index,
  total,
}: {
  currentTask?: AnnotationTask;
  index: number;
  total: number;
}) {
  return (
    <Tooltip
      tooltip={
        <div className="flex flex-col gap-2 p-1 min-w-[200px]">
          <span className="font-bold text-stone-500 dark:text-stone-400">
            {t("ID klip")}
          </span>
          <code className="block p-2 font-mono leading-relaxed text-blue-600 break-all rounded border bg-stone-100 border-stone-200 dark:bg-stone-800 dark:border-stone-700 dark:text-blue-400">
            {currentTask?.uuid}
          </code>
          <div className="flex gap-1.5 items-center italic text-stone-500 dark:text-stone-400">
            <KeyboardKey keys={["Click"]} />
            <span>{t("untuk menyalin")}</span>
          </div>
        </div>
      }
      placement="bottom-start"
      offset={4}
    >
      <button
        type="button"
        disabled={currentTask == null}
        onClick={() => {
          if (currentTask == null) return;
          navigator.clipboard.writeText(currentTask.uuid);
          toast.success(t("ID klip disalin"));
        }}
        className="px-2 py-1 text-sm whitespace-nowrap rounded-md hover:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 dark:hover:bg-stone-700"
      >
        <span className="text-stone-500 dark:text-stone-400">{t("Klip")} </span>
        <span className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">
          {index > 0 ? num(index) : "–"}
        </span>
        <span className="tabular-nums text-stone-500 dark:text-stone-400">
          {" / "}
          {num(total)}
        </span>
      </button>
    </Tooltip>
  );
}

function StepButton({
  label,
  hotkey,
  onClick,
  children,
}: {
  label: string;
  hotkey: string;
  onClick?: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip
      tooltip={
        <div className="inline-flex gap-2 items-center">
          {label}
          <div className="text-xs">
            <KeyboardKey keys={[hotkey]} />
          </div>
        </div>
      }
      placement="bottom"
    >
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="grid place-items-center w-8 h-8 rounded-md text-stone-700 hover:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 dark:text-stone-200 dark:hover:bg-stone-700"
      >
        {children}
      </button>
    </Tooltip>
  );
}

export default function AnnotationProgress({
  currentTask,
  instructions,
  tasks,
  filter,
  fixedFilterFields,
  onNext,
  onPrevious,
  onClearFilterField,
  onGoToTask,
  FilterMenu,
}: {
  currentTask?: AnnotationTask;
  instructions: string;
  tasks: AnnotationTask[];
  filter?: AnnotationTaskFilter;
  fixedFilterFields?: (keyof AnnotationTaskFilter)[];
  onClearFilterField?: (field: keyof AnnotationTaskFilter) => void;
  current?: number | null;
  onNext?: () => void;
  onPrevious?: () => void;
  onGoToTask?: (task: AnnotationTask) => void;
  FilterMenu?: FC<{ close: () => void }>;
}) {
  const {
    missing: pending,
    completed: complete,
    verified,
    needReview,
    total,
  } = useMemo(() => computeAnnotationTasksProgress(tasks), [tasks]);

  const handleSearch = useCallback(
    (value: string | FormEvent<HTMLInputElement>) => {
      let task = tasks.find((t) => t.uuid === value);

      if (task == null) {
        toast.error(t("Klip tidak ditemukan"));
        return;
      }

      onGoToTask?.(task);
    },
    [tasks, onGoToTask],
  );

  const index = currentTask != null ? tasks.indexOf(currentTask) + 1 : 0;
  const done = Math.max(0, total - pending);

  return (
    <div className="flex flex-col gap-1.5 w-full min-w-0">
      <div className="flex flex-wrap gap-x-3 gap-y-2 items-center py-1.5 px-1.5 w-full min-w-0 bg-white rounded-xl border shadow-sm border-stone-200 dark:border-stone-700 dark:bg-stone-900">
        <div className="flex items-center p-0.5 rounded-lg bg-stone-100 dark:bg-stone-800">
          <StepButton
            label={t("Klip sebelumnya")}
            hotkey="p"
            onClick={onPrevious}
          >
            <PreviousIcon className="w-5 h-5" />
          </StepButton>
          <Position currentTask={currentTask} index={index} total={total} />
          <StepButton label={t("Klip berikutnya")} hotkey="n" onClick={onNext}>
            <NextIcon className="w-5 h-5" />
          </StepButton>
        </div>
        <div className="flex flex-1 gap-2.5 items-center px-1 min-w-[11rem]">
          <ProgressBar
            error={needReview}
            verified={verified}
            total={total}
            complete={complete}
            className="mb-0"
          />
          <span className="text-xs whitespace-nowrap tabular-nums text-stone-600 dark:text-stone-300">
            {t("{done}/{total} selesai", {
              done: num(done),
              total: num(total),
            })}
            <span className="hidden sm:inline">
              <span className="text-stone-400 dark:text-stone-500"> · </span>
              {t("sisa {n}", { n: num(pending) })}
            </span>
          </span>
        </div>
        <div className="flex flex-wrap gap-0.5 items-center ml-auto">
          <SearchTask onSubmit={handleSearch} />
          <Dialog
            mode="text"
            variant="secondary"
            padding="px-2.5 py-1.5"
            className={TOOL}
            title={t("Peta klip")}
            label={
              <ToolLabel
                icon={<MapIcon className="w-4 h-4" />}
                text={t("Peta")}
              />
            }
            width="max-w-prose"
          >
            {() => (
              <AnnotationTaskBulletList
                tasks={tasks}
                onTaskClick={onGoToTask}
                currentTask={currentTask ?? undefined}
              />
            )}
          </Dialog>
          <Dialog
            mode="text"
            variant="secondary"
            padding="px-2.5 py-1.5"
            className={TOOL}
            title={t("Saring klip")}
            label={
              <ToolLabel
                icon={<FilterIcon className="w-4 h-4" />}
                text={t("Saring")}
              />
            }
            width="max-w-3xl"
          >
            {({ close }) =>
              FilterMenu == null ? null : <FilterMenu close={close} />
            }
          </Dialog>
          <Dialog
            mode="text"
            variant="secondary"
            padding="px-2.5 py-1.5"
            className={TOOL}
            title={t("Petunjuk anotator")}
            label={
              <ToolLabel
                icon={<InfoIcon className="w-4 h-4" />}
                text={t("Petunjuk")}
              />
            }
            width="max-w-prose"
          >
            {() => (
              <>
                <p className="max-w-prose whitespace-pre-wrap">
                  {instructions}
                </p>
                <ReplayIntro />
              </>
            )}
          </Dialog>
          <ShortcutHelper
            className={TOOL}
            label={<HelpIcon className="w-4 h-4" />}
            shortcuts={SHORTCUTS.map((s) => ({
              ...s,
              label: t(s.label),
              description: t(s.description),
            }))}
          />
        </div>
      </div>
      <div className="overflow-x-auto empty:hidden">
        <FilterBar
          filter={filter}
          withLabel={false}
          filterDef={taskFilterDefs}
          fixedFilterFields={fixedFilterFields ?? []}
          onClearFilterField={onClearFilterField}
        />
      </div>
    </div>
  );
}

/* RIMBA: admins see the annotators' practice of the newest feature from here
 * (annotators get it once on their own page, and again from its Instructions). */
function ReplayIntro() {
  const { replay } = useFeatureIntro();
  return (
    <button
      type="button"
      onClick={() => replay()}
      className="mt-3 rounded-full bg-emerald-700 px-3 py-1 text-sm font-semibold text-white hover:bg-emerald-800"
    >
      {t("Lihat latihan fitur baru (Dengar pilihan)")}
    </button>
  );
}
