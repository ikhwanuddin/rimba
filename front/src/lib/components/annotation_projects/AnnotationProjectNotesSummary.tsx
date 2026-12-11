import { type ComponentProps, type FC } from "react";

import { CheckIcon, IssuesIcon } from "@/lib/components/icons";
import Card from "@/lib/components/ui/Card";
import { H4 } from "@/lib/components/ui/Headings";
import Loading from "@/lib/components/ui/Loading";

import { t } from "@/lib/i18n";
import type * as types from "@/lib/types";

export default function ProjectNotesSummary({
  isLoading = false,
  ...props
}: {
  isLoading?: boolean;
} & ComponentProps<typeof IssuesSummary>) {
  const n =
    (props.clipNotes?.length ?? 0) + (props.soundEventNotes?.length ?? 0);
  return (
    <Card>
      <H4 className="inline-flex gap-2 items-center">
        <IssuesIcon className="inline-block w-5 h-5" />
        {t("Masalah dari anotator")}
        {n > 0 && (
          <span className="py-0.5 px-2 text-xs font-semibold rounded-full bg-rose-100 text-rose-700 tabular-nums dark:bg-rose-400/15 dark:text-rose-200">
            {n}
          </span>
        )}
      </H4>
      {isLoading ? <Loading /> : <IssuesSummary {...props} />}
    </Card>
  );
}

// RIMBA: one list, newest first, clip and box notes together.
function IssuesSummary({
  clipNotes = _emptyClipNotes,
  soundEventNotes = _emptySoundEventNotes,
  SoundEventAnnotationNote,
  ClipAnnotationNote,
}: {
  clipNotes?: types.ClipAnnotationNote[];
  soundEventNotes?: types.SoundEventAnnotationNote[];
  SoundEventAnnotationNote: FC<{
    soundEventAnnotationNote: types.SoundEventAnnotationNote;
  }>;
  ClipAnnotationNote: FC<{ clipAnnotationNote: types.ClipAnnotationNote }>;
}) {
  if (soundEventNotes.length === 0 && clipNotes.length === 0) {
    return <NoIssues />;
  }
  const items = [
    ...clipNotes.map((c) => ({ at: c.note.created_on, clip: c, box: null })),
    ...soundEventNotes.map((b) => ({
      at: b.note.created_on,
      clip: null,
      box: b,
    })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  return (
    <ul className="flex flex-col divide-y divide-stone-100 dark:divide-stone-800">
      {items.map((i) =>
        i.clip ? (
          <ClipAnnotationNote
            key={i.clip.note.uuid}
            clipAnnotationNote={i.clip}
          />
        ) : (
          <SoundEventAnnotationNote
            key={i.box!.note.uuid}
            soundEventAnnotationNote={i.box!}
          />
        ),
      )}
    </ul>
  );
}

function NoIssues() {
  return (
    <div className="flex gap-3 items-center p-3 text-sm rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-400/10 dark:text-emerald-200">
      <CheckIcon className="w-5 h-5 shrink-0" />
      {t(
        "Tidak ada masalah terbuka. Catatan bertanda masalah dari anotator akan muncul di sini.",
      )}
    </div>
  );
}

const _emptyClipNotes: types.ClipAnnotationNote[] = [];
const _emptySoundEventNotes: types.SoundEventAnnotationNote[] = [];
