import { ComponentProps } from "react";

import NotesPanel from "@/lib/components/notes/NotesPanel";

import { t } from "@/lib/i18n";

export default function ClipAnnotationNotes(
  props: Omit<ComponentProps<typeof NotesPanel>, "title">,
) {
  return <NotesPanel title={t("Catatan klip")} {...props} />;
}
