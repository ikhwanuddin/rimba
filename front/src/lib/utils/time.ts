/* RIMBA: times shown to the admin (Report, Kelola -> Akun). */
import { locale, t } from "@/lib/i18n";

/** "11 Des, 08.43 WIB": an absolute time in Way Canguk's time zone. */
export function whenWIB(iso: string | null | undefined): string {
  if (!iso) return "–";
  return (
    new Date(iso).toLocaleString(locale(), {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

/** "3 jam yang lalu" / "3 hours ago" in the interface language. */
export function ago(iso: string, now: number): string {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale(), { numeric: "auto" });
  if (s < 60) return t("baru saja");
  if (s < 3600) return rtf.format(-Math.floor(s / 60), "minute");
  if (s < 86400) return rtf.format(-Math.floor(s / 3600), "hour");
  return rtf.format(-Math.floor(s / 86400), "day");
}

/** Status dot: green = active in the last 15 min, amber = last 24 h. */
export function seenDot(iso: string | null, now: number): string {
  if (iso == null) return "bg-stone-300 dark:bg-stone-600";
  const age = now - new Date(iso).getTime();
  if (age < 15 * 60_000) return "bg-emerald-500 ring-4 ring-emerald-500/20";
  if (age < 24 * 3600_000) return "bg-amber-400";
  return "bg-stone-400 dark:bg-stone-500";
}
