import { NotesIcon } from "@/lib/components/icons";
import CreateNote from "@/lib/components/notes/CreateNote";
import Feed from "@/lib/components/notes/Feed";
import Card from "@/lib/components/ui/Card";
import { H3 } from "@/lib/components/ui/Headings";

import { t } from "@/lib/i18n";
import type { Note, NoteCreate, NoteUpdate, User } from "@/lib/types";

/* RIMBA: with no notes yet the panel goes straight to the write form; the
 * empty placeholder only shows where notes cannot be written (Rifqi, 10 Dec
 * 2026). */
export default function NotesPanel({
  notes,
  title = "Notes",
  currentUser,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
  EmptyNotes = <NoNotes />,
}: {
  title?: string;
  notes: Note[];
  currentUser?: User;
  onCreateNote?: (note: NoteCreate) => void;
  onUpdateNote?: (note: Note, data: NoteUpdate) => void;
  onDeleteNote?: (note: Note) => void;
  EmptyNotes?: JSX.Element;
}) {
  return (
    <Card>
      <H3 className="flex items-center gap-2">
        <NotesIcon className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
        {title}
        {notes.length > 0 && (
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-stone-600 dark:bg-stone-700 dark:text-stone-300">
            {notes.length}
          </span>
        )}
      </H3>
      {notes.length > 0 ? (
        <Feed
          notes={notes}
          currentUser={currentUser}
          onUpdate={onUpdateNote}
          onDelete={onDeleteNote}
        />
      ) : onCreateNote == null ? (
        EmptyNotes
      ) : null}
      {onCreateNote != null && <CreateNote onCreateNote={onCreateNote} />}
    </Card>
  );
}

function NoNotes() {
  return (
    <p className="text-sm text-stone-500 dark:text-stone-400">
      {t("Belum ada catatan.")}
    </p>
  );
}
