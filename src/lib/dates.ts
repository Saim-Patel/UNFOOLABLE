const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 86_400_000;

/** Calendar date (YYYY-MM-DD) in India for the given instant. */
export function istDateString(now: number | Date = Date.now()): string {
  const t = (now instanceof Date ? now.getTime() : now) + IST_OFFSET_MS;
  return new Date(t).toISOString().slice(0, 10);
}

export function daysBetween(fromYmd: string, toYmd: string): number {
  const a = Date.parse(`${fromYmd}T00:00:00Z`);
  const b = Date.parse(`${toYmd}T00:00:00Z`);
  return Math.round((b - a) / DAY_MS);
}

export function msUntilNextIstMidnight(now: number = Date.now()): number {
  const ist = now + IST_OFFSET_MS;
  return (Math.floor(ist / DAY_MS) + 1) * DAY_MS - ist;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

export function prettyDate(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
