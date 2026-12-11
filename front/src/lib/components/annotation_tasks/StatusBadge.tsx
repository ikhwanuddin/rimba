import classNames from "classnames";

import {
  CheckIcon,
  CloseIcon,
  NeedsReviewIcon,
  UserIcon,
  VerifiedIcon,
} from "@/lib/components/icons";

import { t } from "@/lib/i18n";
import type { AnnotationStatusBadge } from "@/lib/types";

const ICONS = {
  assigned: UserIcon,
  completed: CheckIcon,
  verified: VerifiedIcon,
  rejected: NeedsReviewIcon,
};

// RIMBA: tinted pills that keep the name readable in light and dark mode.
const CLASSNAMES = {
  assigned:
    "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-400/30",
  completed:
    "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-400/30",
  verified:
    "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-400/10 dark:text-amber-200 dark:ring-amber-400/30",
  rejected:
    "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-400/10 dark:text-rose-200 dark:ring-rose-400/30",
};

const LABELS = {
  assigned: "Diklaim",
  completed: "Selesai",
  verified: "Terverifikasi",
  rejected: "Perlu ditinjau",
};

export default function StatusBadge({
  badge,
  onClick,
  onRemove,
}: {
  badge: AnnotationStatusBadge;
  onClick?: () => void;
  onRemove?: () => void;
}) {
  const { state } = badge;
  const Icon = ICONS[state];
  const label = t(LABELS[state]);
  return (
    <div
      className={classNames(
        CLASSNAMES[state],
        "inline-flex items-center gap-1 rounded-full py-1 pl-2 ring-1 ring-inset max-w-full",
        onRemove != null ? "pr-1" : "pr-2.5",
      )}
      title={`${label}: ${badge.user?.username ?? ""}`}
    >
      <button
        type="button"
        className="inline-flex gap-1.5 items-center min-w-0 rounded-full focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        disabled={onClick == null}
        onClick={onClick}
      >
        <Icon className="w-4 h-4 shrink-0 stroke-2" />
        <span className="text-sm font-semibold truncate">
          {badge.user?.username}
        </span>
        <span className="text-xs opacity-75 whitespace-nowrap">{label}</span>
      </button>
      {onRemove != null && (
        <button
          type="button"
          aria-label={t("Hapus status")}
          className="grid place-items-center w-5 h-5 rounded-full opacity-60 hover:opacity-100 hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 dark:hover:bg-white/10"
          onClick={onRemove}
        >
          <CloseIcon className="w-3.5 h-3.5 stroke-2" />
        </button>
      )}
    </div>
  );
}
