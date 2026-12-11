import classNames from "classnames";
import { useState } from "react";

import { IssueIcon, NotesIcon } from "@/lib/components/icons";

import { t } from "@/lib/i18n";
import type { NoteCreate } from "@/lib/types";

/* RIMBA: the write form. Empty notes cannot be saved; Ctrl/Cmd+Enter saves a
 * plain note. */
export default function CreateNoteForm({
  onCreateNote,
}: {
  onCreateNote?: (note: NoteCreate) => void;
}) {
  const [message, setMessage] = useState("");
  const empty = message.trim() === "";
  const save = (is_issue: boolean) => {
    if (empty) return;
    onCreateNote?.({ message: message.trim(), is_issue });
    setMessage("");
  };
  const btn =
    "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40";
  return (
    <div className="flex w-full flex-col gap-2">
      <label
        htmlFor="note-message"
        className="text-sm font-medium text-stone-700 dark:text-stone-300"
      >
        {t("Tulis catatan")}
      </label>
      <textarea
        id="note-message"
        name="message"
        rows={2}
        value={message}
        placeholder={t("Tulis catatan di sini...")}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            save(false);
          }
        }}
        className="w-full resize-y rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 dark:border-stone-600 dark:bg-stone-900 dark:text-stone-100"
      />
      <div className="flex flex-row flex-wrap items-center justify-end gap-2">
        <span className="mr-auto text-xs text-stone-500 dark:text-stone-400">
          {t("Pilih simpan sebagai catatan atau tandai sebagai masalah.")}
        </span>
        <button
          type="button"
          disabled={empty}
          onClick={() => save(true)}
          className={classNames(
            btn,
            "border border-red-300 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-900/30",
          )}
        >
          <IssueIcon className="h-4 w-4" />
          {t("Tandai masalah")}
        </button>
        <button
          type="button"
          disabled={empty}
          onClick={() => save(false)}
          className={classNames(
            btn,
            "bg-emerald-700 text-white shadow-sm hover:bg-emerald-800",
          )}
        >
          <NotesIcon className="h-4 w-4" />
          {t("Simpan catatan")}
        </button>
      </div>
    </div>
  );
}
