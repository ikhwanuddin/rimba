import {
  EnvelopeIcon,
  KeyIcon,
  LockClosedIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import type { ComponentType, ReactNode, SVGProps } from "react";

import useActiveUser from "@/app/hooks/api/useActiveUser";

import Button from "@/lib/components/ui/Button";
import Dialog from "@/lib/components/ui/Dialog";
import UserChangePassword from "@/lib/components/users/UserChangePassword";

import { t } from "@/lib/i18n";
import type { User } from "@/lib/types";

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

function initials(user: User): string {
  const words = (user.name || user.username).trim().split(/\s+/);
  return (
    words
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?"
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-800">
      <header className="border-b border-stone-100 px-6 py-4 dark:border-stone-700">
        <h3 className="text-base font-semibold text-stone-900 dark:text-stone-100">
          {title}
        </h3>
        <p className="mt-0.5 text-sm text-stone-500 dark:text-stone-400">
          {description}
        </p>
      </header>
      <div className="divide-y divide-stone-100 dark:divide-stone-700">
        {children}
      </div>
    </section>
  );
}

function Row({
  icon: RowIcon,
  label,
  hint,
  children,
  action,
}: {
  icon: Icon;
  label: string;
  hint?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-row items-center gap-3 px-4 py-4 sm:px-6">
      <div className="flex min-w-0 grow items-start gap-3 sm:gap-4">
        <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
          <RowIcon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 grow">
          <div className="text-xs font-medium uppercase tracking-wide text-stone-500 dark:text-stone-400">
            {label}
          </div>
          <div className="mt-0.5 break-words text-stone-900 dark:text-stone-100">
            {children}
          </div>
          {hint ? (
            <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
              {hint}
            </p>
          ) : null}
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** A row whose value can be edited in place, with Save and Cancel. */
function EditableRow({
  icon,
  label,
  value,
  type = "text",
  placeholder,
  onSave,
}: {
  icon: Icon;
  label: string;
  value: string;
  type?: "text" | "email";
  placeholder?: string;
  onSave: (value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };
  const save = () => {
    const v = draft.trim();
    if (v !== value) onSave(v);
    setEditing(false);
  };
  if (editing)
    return (
      <Row icon={icon} label={label}>
        <form
          className="mt-1 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            autoFocus
            type={type}
            value={draft}
            placeholder={placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && cancel()}
            className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 dark:border-stone-600 dark:bg-stone-900"
          />
          <div className="flex shrink-0 gap-2">
            <Button
              type="submit"
              mode="filled"
              variant="primary"
              padding="px-4 py-2"
              className="font-semibold"
            >
              {t("Simpan")}
            </Button>
            <Button
              type="button"
              mode="outline"
              variant="secondary"
              padding="px-4 py-2"
              onClick={cancel}
            >
              {t("Batal")}
            </Button>
          </div>
        </form>
      </Row>
    );
  return (
    <Row
      icon={icon}
      label={label}
      action={
        <Button
          type="button"
          mode="outline"
          variant="secondary"
          padding="px-3 py-1.5"
          className="gap-1.5"
          onClick={() => {
            setDraft(value);
            setEditing(true);
          }}
        >
          <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
          {t("Ubah")}
        </Button>
      }
    >
      {value || (
        <span className="italic text-stone-400 dark:text-stone-500">
          {t("Belum diisi")}
        </span>
      )}
    </Row>
  );
}

export default function UserProfile(props: { user: User }) {
  const { user } = props;

  const {
    update: { mutate: updateUser },
  } = useActiveUser();

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-700 dark:bg-stone-800">
        <div className="h-24 bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-600" />
        <div className="flex flex-row items-start gap-4 px-6 pb-6">
          <div
            className="-mt-10 grid h-20 w-20 shrink-0 place-items-center rounded-full bg-emerald-100 text-2xl font-bold text-emerald-800 ring-4 ring-white dark:bg-emerald-900 dark:text-emerald-100 dark:ring-stone-800"
            aria-hidden="true"
          >
            {initials(user)}
          </div>
          <div className="min-w-0 pt-3">
            <h2 className="break-words text-xl font-semibold text-stone-900 dark:text-stone-100">
              {user.name || user.username}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-500 dark:text-stone-400">
              <span>@{user.username}</span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-900/40 dark:text-emerald-200">
                {user.is_superuser ? t("Admin") : t("Anotator")}
              </span>
            </div>
          </div>
        </div>
      </section>

      <Section
        title={t("Informasi akun")}
        description={t(
          "Nama tampil muncul di bagian atas halaman dan di dasbor.",
        )}
      >
        <EditableRow
          icon={UserCircleIcon}
          label={t("Nama tampil")}
          value={user.name ?? ""}
          onSave={(name) => updateUser({ name })}
        />
        <EditableRow
          icon={EnvelopeIcon}
          label="Email"
          type="email"
          value={user.email ?? ""}
          onSave={(email) => updateUser({ email })}
        />
        <Row
          icon={LockClosedIcon}
          label={t("Nama pengguna")}
          hint={t("Dipakai untuk masuk, tidak bisa diubah.")}
        >
          {user.username}
        </Row>
      </Section>

      <Section
        title={t("Keamanan")}
        description={t("Ganti kata sandi kapan saja. Minimal 8 karakter.")}
      >
        <Row
          icon={ShieldCheckIcon}
          label={t("Kata sandi")}
          action={
            <Dialog
              mode="filled"
              variant="primary"
              padding="px-4 py-2"
              className="inline-flex gap-2 font-semibold shadow-sm"
              title={t("Ganti kata sandi")}
              label={
                <>
                  <KeyIcon className="h-5 w-5" aria-hidden="true" />
                  {t("Ganti kata sandi")}
                </>
              }
            >
              {({ close }) => <UserChangePassword user={user} onDone={close} />}
            </Dialog>
          }
        >
          <span className="tracking-widest">••••••••</span>
        </Row>
      </Section>
    </div>
  );
}
