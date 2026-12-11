import classNames from "classnames";

import {
  DeleteIcon,
  GoToIcon,
  IssueIcon,
  NoteIcon,
} from "@/lib/components/icons";

import { locale, t } from "@/lib/i18n";
import type * as types from "@/lib/types";

export type NoteProps = {
  note: types.Note;
  noteType?: string;
  canDelete?: boolean;
  canResolve?: boolean;
  onClickNote?: () => void;
  onResolveNote?: () => void;
  onDeleteNote?: () => void;
};

const action =
  "inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors";

export default function Note({
  note,
  canDelete = false,
  canResolve = true,
  noteType = "",
  onClickNote,
  onResolveNote,
  onDeleteNote,
}: NoteProps) {
  const who = note.created_by?.name || note.created_by?.username || "anonim";
  return (
    <li role="article" className="flex gap-3 py-3">
      <div
        className={classNames(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
          note.is_issue
            ? "bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300"
            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
        )}
      >
        {note.is_issue ? (
          <IssueIcon className="h-4 w-4" />
        ) : (
          <NoteIcon className="h-4 w-4" />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="break-words font-semibold text-stone-800 dark:text-stone-100">
            {who}
          </span>
          {note.is_issue && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/50 dark:text-red-200">
              {t("masalah")}
            </span>
          )}
          {noteType ? (
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {noteType}
            </span>
          ) : null}
          <span className="text-xs text-stone-500 dark:text-stone-400">
            {note.created_on.toLocaleString(locale(), {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>
        <p className="whitespace-pre-wrap break-words text-sm text-stone-700 dark:text-stone-300">
          {note.message}
        </p>
        {(onClickNote != null ||
          (note.is_issue && canResolve) ||
          canDelete) && (
          <div className="-ml-2 flex flex-row flex-wrap gap-1">
            {onClickNote != null && (
              <button
                type="button"
                onClick={onClickNote}
                className={classNames(
                  action,
                  "text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-stone-700",
                )}
              >
                <GoToIcon className="h-4 w-4" />
                {t("Lihat")}
              </button>
            )}
            {note.is_issue && canResolve && (
              <button
                type="button"
                onClick={onResolveNote}
                className={classNames(
                  action,
                  "text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-stone-700",
                )}
              >
                <IssueIcon className="h-4 w-4" />
                {t("Selesaikan")}
              </button>
            )}
            {canDelete && (
              <button
                type="button"
                onClick={onDeleteNote}
                className={classNames(
                  action,
                  "text-stone-500 hover:bg-red-50 hover:text-red-700 dark:text-stone-400 dark:hover:bg-stone-700 dark:hover:text-red-300",
                )}
              >
                <DeleteIcon className="h-4 w-4" />
                {t("Hapus")}
              </button>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
