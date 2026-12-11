import type { ReactNode } from "react";
import { useState } from "react";
import { useHotkeys } from "react-hotkeys-hook";

import { HelpIcon } from "@/lib/components/icons";
import Button from "@/lib/components/ui/Button";
import { DialogOverlay } from "@/lib/components/ui/Dialog";
import KeyboardKey from "@/lib/components/ui/KeyboardKey";

import { t } from "@/lib/i18n";
import type { Shortcut } from "@/lib/types";

export default function ShortcutHelper({
  shortcuts,
  label,
  className,
}: {
  shortcuts?: Shortcut[];
  /** RIMBA: button content (default: a help icon) and extra button classes. */
  label?: ReactNode;
  className?: string;
} = {}) {
  const [show, setShow] = useState(false);
  useHotkeys("h", () => setShow((v) => !v));

  const rows = [
    {
      shortcut: "h",
      label: t("Bantuan"),
      description: t("Tampilkan daftar pintasan ini."),
    },
    ...(shortcuts ?? []),
  ];

  return (
    <>
      <Button
        mode="text"
        variant="info"
        type="button"
        className={className}
        title={t("Pintasan keyboard")}
        onClick={() => setShow(true)}
      >
        {label ?? <HelpIcon className="inline-block w-4 h-4 align-middle" />}
      </Button>
      <DialogOverlay
        title={t("Pintasan keyboard")}
        isOpen={show}
        onClose={() => setShow(false)}
      >
        {() => (
          <ul className="flex flex-col w-full max-w-lg divide-y divide-stone-100 dark:divide-stone-700">
            {rows.map((s) => (
              <li
                key={s.shortcut}
                className="grid grid-cols-[5rem_1fr] gap-3 items-start py-2.5 text-left"
              >
                <span className="text-sm">
                  <KeyboardKey keys={[s.shortcut.trim() || "Space"]} />
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {s.label}
                  </span>
                  <span className="text-sm text-stone-500 dark:text-stone-400">
                    {s.description}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </DialogOverlay>
    </>
  );
}
