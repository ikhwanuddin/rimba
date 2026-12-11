import type { ReactNode } from "react";

import Loading from "@/app/loading";

import StatusBadge from "@/lib/components/annotation_tasks/StatusBadge";
import { CheckIcon, CloseIcon, VerifiedIcon } from "@/lib/components/icons";
import KeyboardKey from "@/lib/components/ui/KeyboardKey";
import Tooltip from "@/lib/components/ui/Tooltip";

import { t } from "@/lib/i18n";
import type { AnnotationStatus, AnnotationTask } from "@/lib/types";

const TONES = {
  done: "text-emerald-700 ring-emerald-300 hover:bg-emerald-50 dark:text-emerald-300 dark:ring-emerald-500/40 dark:hover:bg-emerald-500/10",
  review:
    "text-rose-700 ring-rose-300 hover:bg-rose-50 dark:text-rose-300 dark:ring-rose-500/40 dark:hover:bg-rose-500/10",
  verify:
    "text-amber-700 ring-amber-300 hover:bg-amber-50 dark:text-amber-300 dark:ring-amber-500/40 dark:hover:bg-amber-500/10",
};

function Action({
  tone,
  icon,
  label,
  hint,
  hotkey,
  onClick,
}: {
  tone: keyof typeof TONES;
  icon: ReactNode;
  label: string;
  hint: string;
  hotkey: string;
  onClick?: () => void;
}) {
  return (
    <Tooltip
      tooltip={
        <div className="inline-flex gap-2 items-center">
          {hint}
          <div className="text-xs">
            <KeyboardKey keys={[hotkey]} />
          </div>
        </div>
      }
      placement="bottom"
      autoPlacement={false}
    >
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium ring-1 ring-inset focus:outline-none focus:ring-2 focus:ring-emerald-500/50 ${TONES[tone]}`}
      >
        {icon}
        {label}
      </button>
    </Tooltip>
  );
}

export default function AnnotationTaskStatus({
  task,
  isLoading = false,
  onDone,
  onReview,
  onVerify,
  onRemoveBadge,
}: {
  task?: AnnotationTask;
  isLoading?: boolean;
  onDone?: () => void;
  onReview?: () => void;
  onVerify?: () => void;
  onRemoveBadge?: (state: AnnotationStatus) => void;
}) {
  const badges = task?.status_badges ?? [];
  return (
    <div className="flex flex-col gap-2 p-2.5 bg-white rounded-xl border shadow-sm border-stone-200 dark:border-stone-700 dark:bg-stone-900">
      <div className="flex flex-wrap gap-1.5 items-center min-h-[2rem]">
        {isLoading ? (
          <Loading />
        ) : badges.length === 0 ? (
          <span className="text-sm text-stone-500 dark:text-stone-400">
            {t("Belum ada status untuk klip ini.")}
          </span>
        ) : (
          badges.map((badge) => (
            <StatusBadge
              key={`${badge.state}-${badge.user?.id}`}
              badge={badge}
              onRemove={() => onRemoveBadge?.(badge.state)}
            />
          ))
        )}
      </div>
      <div className="flex flex-wrap gap-1.5 items-center pt-2 border-t border-stone-100 dark:border-stone-800">
        <Action
          tone="done"
          icon={<CheckIcon className="w-4 h-4 stroke-2" />}
          label={t("Selesai")}
          hint={t("Tandai klip selesai")}
          hotkey="g"
          onClick={onDone}
        />
        <Action
          tone="review"
          icon={<CloseIcon className="w-4 h-4 stroke-2" />}
          label={t("Tinjau ulang")}
          hint={t("Tandai perlu ditinjau")}
          hotkey="r"
          onClick={onReview}
        />
        <Action
          tone="verify"
          icon={<VerifiedIcon className="w-4 h-4 stroke-2" />}
          label={t("Verifikasi")}
          hint={t("Tandai terverifikasi")}
          hotkey="v"
          onClick={onVerify}
        />
      </div>
    </div>
  );
}
