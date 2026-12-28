import raw from "../data/puzzles.json";
import type { Puzzle } from "../types";
import { daysBetween, istDateString } from "./dates";

export const PUZZLES = raw as unknown as Puzzle[];

/** First day (India time) that case #1 is live. Set VITE_START_DATE=YYYY-MM-DD for launch. */
export const START_DATE: string = import.meta.env.VITE_START_DATE || __BUILD_DATE__;

export type Today =
  | { status: "before"; startsOn: string }
  | { status: "live"; n: number }
  | { status: "after" };

/** ?case=N lets the author preview any case. Only enabled in dev or when VITE_ALLOW_PREVIEW=true. */
function previewCase(): number | null {
  if (!(import.meta.env.DEV || import.meta.env.VITE_ALLOW_PREVIEW === "true")) return null;
  if (typeof window === "undefined") return null;
  const c = Number(new URLSearchParams(window.location.search).get("case"));
  return Number.isInteger(c) && c >= 1 && c <= PUZZLES.length ? c : null;
}

export function getToday(now: number = Date.now()): Today {
  const preview = previewCase();
  if (preview) return { status: "live", n: preview };
  const d = daysBetween(START_DATE, istDateString(now));
  if (d < 0) return { status: "before", startsOn: START_DATE };
  if (d >= PUZZLES.length) return { status: "after" };
  return { status: "live", n: d + 1 };
}

export function getPuzzle(id: number): Puzzle | undefined {
  return PUZZLES.find((p) => p.id === id);
}

/** Cases a player may open: everything up to today's case, or all once the run has ended. */
export function isUnlocked(id: number, today: Today): boolean {
  if (today.status === "before") return false;
  if (today.status === "after") return true;
  return id <= today.n;
}
