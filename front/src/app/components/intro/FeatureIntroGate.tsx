/* RIMBA: "what's new" introductions, one per released annotator feature.
 *
 * An annotator account (not an admin) must finish every introduction in
 * INTROS once before the pages load: the page behind is not rendered, so no
 * clip is claimed, no key reaches the annotation page and nothing is saved
 * while practising. Finishing stores only the feature key for the account
 * (/api/v1/feature_intros). Anyone can open an introduction again from the
 * annotation page's Instructions (useFeatureIntro().replay), admins included.
 *
 * A new release with a feature to introduce adds one entry to INTROS; the key
 * must be new, so every account sees it once. */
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

import api from "@/app/api";

import ListenIntro from "./ListenIntro";

type IntroProps = { onDone: () => void; busy: boolean; error: string | null };

export const INTROS: { key: string; Component: ComponentType<IntroProps> }[] = [
  // RIMBA 0.13.0
  { key: "dengar-pilihan", Component: ListenIntro },
];

const Ctx = createContext<{ replay: (key?: string) => void }>({
  replay: () => {},
});

export function useFeatureIntro() {
  return useContext(Ctx);
}

export default function FeatureIntroGate({
  mandatory,
  children,
}: {
  mandatory: boolean;
  children: ReactNode;
}) {
  const client = useQueryClient();
  const finished = useQuery({
    queryKey: ["feature_intros"],
    queryFn: api.featureIntros.list,
    staleTime: Infinity,
  });
  const [replaying, setReplaying] = useState<string | null>(null);

  const pending = mandatory
    ? INTROS.find((i) => !(finished.data ?? []).includes(i.key))
    : undefined;
  const current = replaying
    ? INTROS.find((i) => i.key === replaying)
    : finished.isSuccess
      ? pending
      : undefined;

  const finish = useMutation({
    mutationFn: api.featureIntros.finish,
    onSuccess: (data) => {
      client.setQueryData(["feature_intros"], data);
      setReplaying(null);
    },
  });

  const replay = useCallback(
    (key?: string) => setReplaying(key ?? INTROS[INTROS.length - 1].key),
    [],
  );

  // An annotator waits for the list (one small request); if it cannot be
  // loaded the pages open as before rather than locking the account out.
  if (mandatory && finished.isLoading) return null;

  return (
    <Ctx.Provider value={{ replay }}>
      {current ? (
        <IntroDialog>
          <current.Component
            key={current.key}
            busy={finish.isPending}
            error={finish.error ? String(finish.error.message) : null}
            onDone={() => finish.mutate(current.key)}
          />
        </IntroDialog>
      ) : (
        children
      )}
    </Ctx.Provider>
  );
}

function IntroDialog({ children }: { children: ReactNode }) {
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
        className="w-full max-w-3xl overflow-hidden bg-white shadow-2xl outline-none dark:bg-stone-900 sm:rounded-2xl"
      >
        {children}
      </div>
    </div>
  );
}
