"use client";

/**
 * RIMBA: Kelola -> Akun. The admin creates annotator accounts, resets their
 * passwords, renames them and switches them off. Accounts are never deleted,
 * so the answers they gave stay attributed.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import classNames from "classnames";
import { useRouter } from "next/navigation";
import { type ReactNode, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";

import useIsAdmin from "@/app/hooks/useIsAdmin";

import api from "@/app/api";
import UserContext from "@/app/contexts/user";

import { AddIcon, CheckIcon, CopyIcon, EditIcon } from "@/lib/components/icons";
import Input from "@/lib/components/inputs/Input";
import Button from "@/lib/components/ui/Button";
import { DialogOverlay } from "@/lib/components/ui/Dialog";
import Hero from "@/lib/components/ui/Hero";

import type { Account } from "@/lib/api/user";
import { num, t } from "@/lib/i18n";
import { ago, seenDot, whenWIB } from "@/lib/utils/time";

// Short Way Canguk words: a password that is easy to read out and type.
const WORDS = [
  "rimba",
  "hutan",
  "rangkong",
  "kuau",
  "murai",
  "cucak",
  "elang",
  "merak",
  "kancil",
  "tapir",
  "siamang",
  "owa",
  "gajah",
  "badak",
  "rusa",
  "kijang",
  "pelatuk",
  "tekukur",
  "punai",
  "srigunting",
  "kepudang",
  "cica",
  "sikatan",
  "takur",
  "paok",
  "kipasan",
  "meranti",
  "rotan",
  "embun",
  "sungai",
  "lumut",
  "pakis",
  "damar",
  "bambu",
  "kabut",
  "senja",
  "fajar",
  "batu",
  "akar",
  "daun",
];

function randomPassword(): string {
  const r = new Uint32Array(4);
  crypto.getRandomValues(r);
  const w = (i: number) => WORDS[r[i] % WORDS.length];
  return `${w(0)}-${w(1)}-${w(2)}-${String(r[3] % 10000).padStart(4, "0")}`;
}

function nextUsername(accounts: Account[]): string {
  const taken = new Set(accounts.map((a) => a.username));
  for (let i = 1; i < 1000; i++) if (!taken.has(`wcs${i}`)) return `wcs${i}`;
  return "";
}

function errorText(error: unknown): string {
  const detail = (error as AxiosError<{ detail?: unknown }>)?.response?.data
    ?.detail;
  if (detail === "REGISTER_USER_ALREADY_EXISTS")
    return t("Nama pengguna atau email itu sudah dipakai akun lain.");
  if (detail === "UPDATE_USER_EMAIL_ALREADY_EXISTS")
    return t("Email itu sudah dipakai akun lain.");
  if (typeof detail === "object" && detail != null && "reason" in detail)
    return t(String((detail as { reason: string }).reason));
  if (Array.isArray(detail)) return t("Isian belum benar. Periksa lagi.");
  // RIMBA's own messages are already sentences in Indonesian
  if (typeof detail === "string" && detail.includes(" ")) return t(detail);
  return t("Gagal menyimpan. Coba lagi.");
}

const USERNAME = /^[a-z0-9][a-z0-9._-]{1,31}$/;

export default function Page() {
  const isAdmin = useIsAdmin();
  const router = useRouter();
  const me = useContext(UserContext);
  const { data, isLoading, dataUpdatedAt } = useQuery({
    queryKey: ["rimba-accounts"],
    queryFn: api.user.accounts,
    enabled: isAdmin,
    refetchInterval: 60_000,
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isAdmin) router.replace("/");
  }, [isAdmin, router]);
  if (!isAdmin) return null;

  const accounts = data ?? [];
  const now = dataUpdatedAt || Date.now();
  const annotators = accounts.filter((a) => !a.admin && !a.test);
  const tests = accounts.filter((a) => a.test).length;
  const online = annotators.filter(
    (a) =>
      a.last_seen != null &&
      now - new Date(a.last_seen).getTime() < 15 * 60_000,
  ).length;
  const off = annotators.filter((a) => !a.active).length;

  return (
    <>
      <Hero
        text={t("Akun")}
        note={t(
          "Buat akun untuk anotator, atur ulang kata sandi, atau nonaktifkan akun yang tidak dipakai lagi. Akun tidak dihapus supaya jawabannya tetap tercatat atas namanya.",
        )}
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Stat label={t("anotator")} value={annotators.length} />
          <Stat label={t("aktif 15 menit terakhir")} value={online} dot />
          {off > 0 && <Stat label={t("nonaktif")} value={off} />}
          {tests > 0 && <Stat label={t("akun uji")} value={tests} />}
          <Button
            mode="filled"
            variant="primary"
            padding="px-4 py-2"
            className="ml-auto gap-1.5 font-semibold"
            onClick={() => setCreating(true)}
          >
            <AddIcon className="h-5 w-5" />
            {t("Buat akun")}
          </Button>
        </div>

        {isLoading ? (
          <p className="text-stone-500 dark:text-stone-400">{t("Memuat…")}</p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {accounts.map((a) => (
              <AccountCard
                key={a.id}
                account={a}
                now={now}
                self={a.id === me?.id}
              />
            ))}
          </ul>
        )}
      </div>
      <CreateDialog
        open={creating}
        onClose={() => setCreating(false)}
        suggested={nextUsername(accounts)}
      />
    </>
  );
}

function Stat({
  label,
  value,
  dot = false,
}: {
  label: string;
  value: number;
  dot?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-700">
      {dot && <span className="h-2 w-2 rounded-full bg-emerald-500" />}
      <span className="font-semibold tabular-nums text-stone-900 dark:text-stone-100">
        {num(value)}
      </span>
      <span className="text-stone-500 dark:text-stone-400">{label}</span>
    </span>
  );
}

const AVATAR = [
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200",
  "bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200",
  "bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-400/15 dark:text-violet-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-200",
];

function initials(a: Account) {
  const words = (a.name || a.username)
    .replace(/[()[\]{}@.,_\-]/g, " ")
    .trim()
    .split(/\s+/);
  return ((words[0]?.[0] ?? "?") + (words[1]?.[0] ?? "")).toUpperCase();
}

function AccountCard({
  account: a,
  now,
  self,
}: {
  account: Account;
  now: number;
  self: boolean;
}) {
  const [dialog, setDialog] = useState<
    null | "name" | "password" | "active" | "test"
  >(null);
  const tone =
    AVATAR[
      a.username.split("").reduce((s, c) => s + c.charCodeAt(0), 0) %
        AVATAR.length
    ];
  return (
    <li
      className={classNames(
        "flex flex-col rounded-2xl bg-white shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-700",
        !a.active && "opacity-70",
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <span
          className={classNames(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold",
            tone,
          )}
        >
          {initials(a)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="min-w-0 break-words font-semibold text-stone-900 dark:text-stone-100">
              {a.name || a.username}
            </span>
            {a.admin && <Badge tone="violet">{t("Admin")}</Badge>}
            {self && <Badge tone="emerald">{t("Anda")}</Badge>}
            {a.test && <Badge tone="sky">{t("Akun uji")}</Badge>}
            {!a.active && <Badge tone="stone">{t("nonaktif")}</Badge>}
          </div>
          <span className="break-words text-sm text-stone-500 dark:text-stone-400">
            @{a.username}
          </span>
        </div>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 px-4 pb-4 text-sm">
        <dt className="text-stone-500 dark:text-stone-400">
          {t("Aktif terakhir")}
        </dt>
        <dd className="flex min-w-0 items-center gap-2 font-medium text-stone-900 dark:text-stone-100">
          <span
            className={classNames(
              "h-2 w-2 shrink-0 rounded-full",
              seenDot(a.last_seen, now),
            )}
          />
          <span title={whenWIB(a.last_seen)}>
            {a.last_seen ? ago(a.last_seen, now) : t("Belum pernah masuk")}
          </span>
        </dd>
        <dt className="text-stone-500 dark:text-stone-400">
          {t("Masuk terakhir")}
        </dt>
        <dd className="text-stone-700 dark:text-stone-300">
          {whenWIB(a.last_login)}
        </dd>
        <dt className="text-stone-500 dark:text-stone-400">{t("Dibuat")}</dt>
        <dd className="text-stone-700 dark:text-stone-300">
          {whenWIB(a.created)}
        </dd>
      </dl>
      <div className="mt-auto flex flex-wrap gap-1 border-t border-stone-100 p-2 dark:border-stone-800">
        <CardAction onClick={() => setDialog("name")}>
          <EditIcon className="h-4 w-4" />
          {t("Ganti nama")}
        </CardAction>
        <CardAction onClick={() => setDialog("password")}>
          {t("Atur ulang sandi")}
        </CardAction>
        {!a.admin && (
          <CardAction onClick={() => setDialog("test")}>
            {a.test ? t("Jadikan akun biasa") : t("Jadikan akun uji")}
          </CardAction>
        )}
        {!self && (
          <CardAction
            onClick={() => setDialog("active")}
            className={
              "ml-auto " +
              (a.active
                ? "text-rose-700 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-400/10"
                : "text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-400/10")
            }
          >
            {a.active ? t("Nonaktifkan") : t("Aktifkan lagi")}
          </CardAction>
        )}
      </div>
      {dialog === "name" && (
        <RenameDialog account={a} onClose={() => setDialog(null)} />
      )}
      {dialog === "password" && (
        <PasswordDialog account={a} onClose={() => setDialog(null)} />
      )}
      {dialog === "active" && (
        <ActiveDialog account={a} onClose={() => setDialog(null)} />
      )}
      {dialog === "test" && (
        <TestDialog account={a} onClose={() => setDialog(null)} />
      )}
    </li>
  );
}

function Badge({
  tone,
  children,
}: {
  tone: "violet" | "emerald" | "stone" | "sky";
  children: ReactNode;
}) {
  const c = {
    violet:
      "bg-violet-50 text-violet-800 ring-violet-200 dark:bg-violet-400/10 dark:text-violet-200 dark:ring-violet-400/30",
    emerald:
      "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-400/10 dark:text-emerald-200 dark:ring-emerald-400/30",
    stone:
      "bg-stone-100 text-stone-600 ring-stone-200 dark:bg-stone-700/50 dark:text-stone-300 dark:ring-stone-600",
    sky: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-400/10 dark:text-sky-200 dark:ring-sky-400/30",
  }[tone];
  return (
    <span
      className={classNames(
        "rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        c,
      )}
    >
      {children}
    </span>
  );
}

function CardAction({
  onClick,
  className,
  children,
}: {
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={classNames(
        "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium",
        className ??
          "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-stone-800",
      )}
    >
      {children}
    </button>
  );
}

function useSaveAccount(onSuccess?: () => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...data
    }: { id: string } & Parameters<typeof api.user.updateAccount>[1]) =>
      api.user.updateAccount(id, data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["rimba-accounts"] });
      onSuccess?.();
    },
  });
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
        {label}
      </span>
      {children}
      {hint && (
        <span className="text-xs text-stone-500 dark:text-stone-400">
          {hint}
        </span>
      )}
    </label>
  );
}

function ErrorLine({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:bg-rose-400/10 dark:text-rose-200">
      {text}
    </p>
  );
}

function PasswordInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex gap-2">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        className="font-mono"
      />
      <Button
        type="button"
        mode="outline"
        variant="secondary"
        padding="px-3 py-2"
        className="shrink-0 whitespace-nowrap"
        onClick={() => onChange(randomPassword())}
      >
        {t("Acak lagi")}
      </Button>
    </div>
  );
}

/* Shown once after creating an account or resetting its password: the admin
 * copies it and sends it privately. */
function Credentials({
  username,
  password,
  onDone,
  title,
}: {
  username: string;
  password: string;
  onDone: () => void;
  title: string;
}) {
  const [copied, setCopied] = useState(false);
  const text = [
    "RIMBA",
    `${t("Alamat")}: ${window.location.origin}`,
    `${t("Nama pengguna")}: ${username}`,
    `${t("Kata sandi")}: ${password}`,
  ].join("\n");
  return (
    <div className="flex w-[min(28rem,calc(100vw-5rem))] flex-col gap-4">
      <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-200">
        <CheckIcon className="h-5 w-5" />
        <span className="font-semibold">{title}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl bg-white p-4 text-sm ring-1 ring-stone-200 dark:bg-stone-800 dark:ring-stone-600">
        <dt className="text-stone-500 dark:text-stone-400">{t("Alamat")}</dt>
        <dd className="break-all">{window.location.origin}</dd>
        <dt className="text-stone-500 dark:text-stone-400">
          {t("Nama pengguna")}
        </dt>
        <dd className="font-mono font-semibold">{username}</dd>
        <dt className="text-stone-500 dark:text-stone-400">
          {t("Kata sandi")}
        </dt>
        <dd className="break-all font-mono font-semibold">{password}</dd>
      </dl>
      <p className="text-sm text-stone-600 dark:text-stone-400">
        {t(
          "Salin sekarang dan kirim lewat jalur pribadi. Kata sandi ini tidak bisa dilihat lagi setelah jendela ditutup; kalau lupa, atur ulang saja.",
        )}
      </p>
      <div className="flex justify-end gap-2">
        <Button
          mode="outline"
          variant="primary"
          padding="px-3 py-2"
          className="gap-1.5"
          onClick={async () => {
            await navigator.clipboard?.writeText(text);
            setCopied(true);
          }}
        >
          {copied ? (
            <CheckIcon className="h-4 w-4" />
          ) : (
            <CopyIcon className="h-4 w-4" />
          )}
          {copied ? t("Tersalin") : t("Salin info masuk")}
        </Button>
        <Button
          mode="filled"
          variant="primary"
          padding="px-4 py-2"
          onClick={onDone}
        >
          {t("Selesai")}
        </Button>
      </div>
    </div>
  );
}

function CreateDialog({
  open,
  onClose,
  suggested,
}: {
  open: boolean;
  onClose: () => void;
  suggested: string;
}) {
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isTest, setIsTest] = useState(false);
  const [done, setDone] = useState<null | {
    username: string;
    password: string;
  }>(null);
  const create = useMutation({
    mutationFn: api.user.createAccount,
    onSuccess: (_, vars) => {
      client.invalidateQueries({ queryKey: ["rimba-accounts"] });
      setDone({ username: vars.username, password: vars.password });
    },
  });

  useEffect(() => {
    if (open) {
      setName("");
      setUsername(suggested);
      setEmail("");
      setPassword(randomPassword());
      setIsTest(false);
      setDone(null);
      create.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const user = username.trim().toLowerCase();
  const badUser = user.length > 0 && !USERNAME.test(user);
  const ready =
    name.trim().length > 0 && USERNAME.test(user) && password.length >= 8;

  return (
    <DialogOverlay
      title={done ? t("Akun siap") : t("Buat akun anotator")}
      isOpen={open}
      onClose={onClose}
    >
      {() =>
        done ? (
          <Credentials
            title={t("Akun {u} sudah dibuat.", { u: done.username })}
            username={done.username}
            password={done.password}
            onDone={onClose}
          />
        ) : (
          <form
            className="flex w-[min(28rem,calc(100vw-5rem))] flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!ready) return;
              create.mutate({
                username: user,
                name: name.trim(),
                email: email.trim() || `${user}@rimba.ikhwanuddin.com`,
                password,
                is_test: isTest,
              });
            }}
          >
            <Field
              label={t("Nama tampilan")}
              hint={t("Nama orangnya, tampil di Laporan. Contoh: Laji Utoyo.")}
            >
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </Field>
            <Field
              label={t("Nama pengguna")}
              hint={
                badUser
                  ? t("Huruf kecil, angka, titik, - atau _ saja, tanpa spasi.")
                  : t("Dipakai untuk masuk. Huruf kecil tanpa spasi.")
              }
            >
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="font-mono"
              />
            </Field>
            <Field
              label={t("Email (opsional)")}
              hint={t(
                "Hanya penanda; RIMBA tidak mengirim email. Masuk ke situs tetap lewat Cloudflare Access.",
              )}
            >
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
              />
            </Field>
            <Field
              label={t("Kata sandi")}
              hint={t(
                "Dibuat acak dan mudah dibaca. Boleh diganti, minimal 8 karakter. Anotator bisa menggantinya sendiri di Profil.",
              )}
            >
              <PasswordInput value={password} onChange={setPassword} />
            </Field>
            <label
              className={classNames(
                "flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition-colors",
                isTest
                  ? "bg-sky-50 ring-sky-300 dark:bg-sky-400/10 dark:ring-sky-400/40"
                  : "ring-stone-200 hover:bg-stone-50 dark:ring-stone-700 dark:hover:bg-stone-800",
              )}
            >
              <input
                type="checkbox"
                checked={isTest}
                onChange={(e) => setIsTest(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-stone-300 text-sky-600 focus:ring-sky-500"
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-stone-800 dark:text-stone-200">
                  {t("Akun uji")}
                </span>
                <span className="text-xs text-stone-500 dark:text-stone-400">
                  {TEST_NOTE()}
                </span>
              </span>
            </label>
            <ErrorLine text={create.isError ? errorText(create.error) : null} />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                mode="text"
                variant="secondary"
                padding="px-3 py-2"
                onClick={onClose}
              >
                {t("Batal")}
              </Button>
              <Button
                type="submit"
                mode="filled"
                variant="primary"
                padding="px-4 py-2"
                className="font-semibold"
                disabled={!ready || create.isPending}
              >
                {create.isPending ? t("Menyimpan…") : t("Buat akun")}
              </Button>
            </div>
          </form>
        )
      }
    </DialogOverlay>
  );
}

const TEST_NOTE = () =>
  t(
    "Untuk mencoba RIMBA sebagai anotator. Tidak terlihat anotator lain, jawabannya tidak masuk Laporan maupun saran tim, dan mengambil klip dari ujung antrean. Kalau anotator lain kemudian mendapat klip itu, jawaban akun uji di klip itu dihapus.",
  );

function TestDialog({
  account: a,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: () => api.user.setTestAccount(a.id, !a.test),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ["rimba-accounts"] });
      toast.success(
        a.test ? t("Sekarang akun biasa.") : t("Sekarang akun uji."),
      );
      onClose();
    },
  });
  return (
    <DialogOverlay
      title={
        a.test
          ? t("Jadikan {name} akun biasa?", { name: a.name || a.username })
          : t("Jadikan {name} akun uji?", { name: a.name || a.username })
      }
      onClose={onClose}
    >
      {() => (
        <div className="flex w-[min(26rem,calc(100vw-5rem))] flex-col gap-4">
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {a.test
              ? t(
                  "@{u} jadi anotator biasa: terlihat anotator lain dan jawabannya masuk Laporan.",
                  { u: a.username },
                )
              : TEST_NOTE()}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {t("Hanya bisa diubah selama akun ini belum punya jawaban.")}
          </p>
          <ErrorLine text={save.isError ? errorText(save.error) : null} />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              mode="text"
              variant="secondary"
              padding="px-3 py-2"
              onClick={onClose}
            >
              {t("Batal")}
            </Button>
            <Button
              mode="filled"
              variant="primary"
              padding="px-4 py-2"
              disabled={save.isPending}
              onClick={() => save.mutate()}
            >
              {a.test ? t("Jadikan akun biasa") : t("Jadikan akun uji")}
            </Button>
          </div>
        </div>
      )}
    </DialogOverlay>
  );
}

function RenameDialog({
  account: a,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const [name, setName] = useState(a.name ?? "");
  const save = useSaveAccount(() => {
    toast.success(t("Nama disimpan."));
    onClose();
  });
  return (
    <DialogOverlay title={t("Ganti nama tampilan")} onClose={onClose}>
      {() => (
        <form
          className="flex w-[min(24rem,calc(100vw-5rem))] flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) save.mutate({ id: a.id, name: name.trim() });
          }}
        >
          <Field
            label={t("Nama tampilan")}
            hint={t("Nama pengguna @{u} tidak berubah.", { u: a.username })}
          >
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />
          </Field>
          <ErrorLine text={save.isError ? errorText(save.error) : null} />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              mode="text"
              variant="secondary"
              padding="px-3 py-2"
              onClick={onClose}
            >
              {t("Batal")}
            </Button>
            <Button
              type="submit"
              mode="filled"
              variant="primary"
              padding="px-4 py-2"
              disabled={!name.trim() || save.isPending}
            >
              {t("Simpan")}
            </Button>
          </div>
        </form>
      )}
    </DialogOverlay>
  );
}

function PasswordDialog({
  account: a,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const [password, setPassword] = useState(randomPassword);
  const [saved, setSaved] = useState(false);
  const save = useSaveAccount(() => setSaved(true));
  return (
    <DialogOverlay
      title={saved ? t("Kata sandi baru") : t("Atur ulang kata sandi")}
      onClose={onClose}
    >
      {() =>
        saved ? (
          <Credentials
            title={t("Kata sandi {u} sudah diganti.", { u: a.username })}
            username={a.username}
            password={password}
            onDone={onClose}
          />
        ) : (
          <form
            className="flex w-[min(28rem,calc(100vw-5rem))] flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (password.length >= 8) save.mutate({ id: a.id, password });
            }}
          >
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {t(
                "Untuk {name} (@{u}) yang lupa kata sandinya. Kata sandi lama langsung tidak berlaku.",
                { name: a.name || a.username, u: a.username },
              )}
            </p>
            <Field label={t("Kata sandi baru")} hint={t("Minimal 8 karakter.")}>
              <PasswordInput value={password} onChange={setPassword} />
            </Field>
            <ErrorLine text={save.isError ? errorText(save.error) : null} />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                mode="text"
                variant="secondary"
                padding="px-3 py-2"
                onClick={onClose}
              >
                {t("Batal")}
              </Button>
              <Button
                type="submit"
                mode="filled"
                variant="primary"
                padding="px-4 py-2"
                disabled={password.length < 8 || save.isPending}
              >
                {t("Simpan kata sandi")}
              </Button>
            </div>
          </form>
        )
      }
    </DialogOverlay>
  );
}

function ActiveDialog({
  account: a,
  onClose,
}: {
  account: Account;
  onClose: () => void;
}) {
  const save = useSaveAccount(() => {
    toast.success(
      a.active ? t("Akun dinonaktifkan.") : t("Akun diaktifkan lagi."),
    );
    onClose();
  });
  return (
    <DialogOverlay
      title={
        a.active
          ? t("Nonaktifkan {name}?", { name: a.name || a.username })
          : t("Aktifkan lagi {name}?", { name: a.name || a.username })
      }
      onClose={onClose}
    >
      {() => (
        <div className="flex w-[min(26rem,calc(100vw-5rem))] flex-col gap-4">
          <p className="text-sm text-stone-600 dark:text-stone-300">
            {a.active
              ? t(
                  "@{u} langsung tidak bisa masuk dan memakai RIMBA. Jawaban yang sudah diberikan tetap tersimpan atas namanya. Bisa diaktifkan lagi kapan saja.",
                  { u: a.username },
                )
              : t("@{u} bisa masuk lagi dengan kata sandi yang lama.", {
                  u: a.username,
                })}
          </p>
          <ErrorLine text={save.isError ? errorText(save.error) : null} />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              mode="text"
              variant="secondary"
              padding="px-3 py-2"
              onClick={onClose}
            >
              {t("Batal")}
            </Button>
            <Button
              mode="filled"
              variant={a.active ? "danger" : "primary"}
              padding="px-4 py-2"
              disabled={save.isPending}
              onClick={() => save.mutate({ id: a.id, is_active: !a.active })}
            >
              {a.active ? t("Nonaktifkan") : t("Aktifkan lagi")}
            </Button>
          </div>
        </div>
      )}
    </DialogOverlay>
  );
}
