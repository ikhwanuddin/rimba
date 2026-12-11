/* RIMBA: "what's new" introductions, one per released annotator feature.
 *
 * For an annotator account (not an admin) each introduction in INTROS opens by
 * itself until it has been shown twice, at most once a day (Rifqi, 11 Dec
 * 2026: once was not enough), whether it was finished or closed with the X.
 * While it is open the page behind is not rendered, so no clip is claimed, no
 * key reaches the annotation page and nothing is saved while practising. The
 * server keeps per account and feature only how often it opened by itself and
 * whether the practice was finished (/api/v1/feature_intros). Anyone can open
 * an introduction again with the "Fitur baru" button in the top bar (on every
 * page, so also right after closing it on Beranda) or from its Instructions
 * (useFeatureIntro().replay), admins included; replays are not counted. The
 * top bar is passed as `header` so it sits inside the context and stays
 * rendered behind the dialog.
 *
 * A new release with a feature to introduce adds one entry to INTROS; the key
 * must be new, so every account sees it. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type ComponentType,
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";

import api from "@/app/api";

import { CloseIcon } from "@/lib/components/icons";

import { t } from "@/lib/i18n";

import ListenIntro from "./ListenIntro";

type IntroProps = { onDone: () => void; busy: boolean; error: string | null };

export const INTROS: {
  key: string;
  title: string;
  Component: ComponentType<IntroProps>;
}[] = [
  // RIMBA 0.13.0
  { key: "dengar-pilihan", title: "Dengar pilihan", Component: ListenIntro },
];

const Ctx = createContext<{
  replay: (key?: string) => void;
  /* the newest introduction has not been finished by this account yet */
  fresh: boolean;
}>({
  replay: () => {},
  fresh: false,
});

export function useFeatureIntro() {
  return useContext(Ctx);
}

export default function FeatureIntroGate({
  auto,
  header,
  children,
}: {
  auto: boolean;
  header?: ReactNode;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const states = useQuery({
    queryKey: ["feature_intros"],
    queryFn: api.featureIntros.list,
    staleTime: Infinity,
  });
  const [replaying, setReplaying] = useState<string | null>(null);
  // closed in this visit: stays closed even if saving that failed
  const [closed, setClosed] = useState<string[]>([]);

  const state = (key: string) =>
    (states.data ?? []).find((s) => s.feature === key);
  const due = auto
    ? INTROS.find((i) => {
        const s = state(i.key);
        return !closed.includes(i.key) && (s == null || s.due);
      })
    : undefined;
  const current = replaying
    ? INTROS.find((i) => i.key === replaying)
    : states.isSuccess
      ? due
      : undefined;
  const isReplay = replaying != null;
  const newest = INTROS[INTROS.length - 1];
  const fresh = states.isSuccess && !state(newest.key)?.finished;

  const record = useMutation({
    mutationFn: api.featureIntros.record,
    onSuccess: (data) => client.setQueryData(["feature_intros"], data),
  });

  const replay = useCallback(
    (key?: string) => setReplaying(key ?? INTROS[INTROS.length - 1].key),
    [],
  );

  const finish = () => {
    if (!current) return;
    const key = current.key;
    if (isReplay && state(key)?.finished) {
      setReplaying(null);
      return;
    }
    record.mutate(
      { feature: key, shown: !isReplay, finished: true },
      {
        onSuccess: () => {
          setClosed((c) => [...c, key]);
          setReplaying(null);
        },
      },
    );
  };

  const close = () => {
    if (!current) return;
    const key = current.key;
    setClosed((c) => [...c, key]);
    if (isReplay) setReplaying(null);
    else {
      record.mutate({ feature: key, shown: true, finished: false });
      toast(t("Latihan bisa dibuka lagi lewat tombol Fitur baru di atas."), {
        id: "intro-closed",
        // not top-right: there it would cover the button it points to
        position: "bottom-center",
        duration: 6000,
      });
    }
  };

  // An annotator waits for the list (one small request); if it cannot be
  // loaded the pages open as before rather than locking the account out.
  const waiting = auto && states.isLoading;

  return (
    <Ctx.Provider value={{ replay, fresh }}>
      {header}
      {waiting ? null : current ? (
        <IntroDialog onClose={close}>
          <current.Component
            key={current.key}
            busy={record.isPending}
            error={record.error ? String(record.error.message) : null}
            onDone={finish}
          />
        </IntroDialog>
      ) : (
        children
      )}
    </Ctx.Provider>
  );
}

function IntroDialog({
  children,
  onClose,
}: {
  children: ReactNode;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.focus();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);
  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-stone-950/70 backdrop-blur-sm sm:items-center sm:p-6">
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-labelledby="intro-title"
        tabIndex={-1}
        className="relative w-full max-w-3xl overflow-hidden bg-white shadow-2xl outline-none dark:bg-stone-900 sm:rounded-2xl"
      >
        {/* Esc is taken by the practice (it clears the box), so closing is
            only this button */}
        <button
          type="button"
          onClick={onClose}
          title={t("Tutup. Bisa dibuka lagi lewat tombol Fitur baru di atas.")}
          className="absolute right-3 top-3 z-10 inline-flex h-9 items-center gap-1 rounded-full bg-black/20 pl-2.5 pr-3 text-sm font-medium text-white backdrop-blur transition hover:bg-black/35 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <CloseIcon className="h-4 w-4" aria-hidden="true" />
          {t("Tutup")}
        </button>
        {children}
      </div>
    </div>
  );
}
