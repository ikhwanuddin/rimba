import React from "react";

import NoteComponent from "@/lib/components/notes/Note";

import type { Note, User } from "@/lib/types";

export default function Feed({
  notes,
  currentUser,
  onUpdate,
  onDelete,
}: {
  notes: Note[];
  currentUser?: User;
  onUpdate?: (note: Note, data: Partial<Note>) => void;
  onDelete?: (note: Note) => void;
}) {
  return (
    <ul
      aria-label="feed"
      role="feed"
      className="flex flex-col divide-y divide-stone-100 dark:divide-stone-700"
    >
      {notes.map((note) => (
        <NoteComponent
          key={note.uuid}
          note={note}
          canDelete={currentUser?.id === note.created_by?.id}
          onResolveNote={() => onUpdate?.(note, { is_issue: false })}
          onDeleteNote={() => onDelete?.(note)}
        />
      ))}
    </ul>
  );
}
