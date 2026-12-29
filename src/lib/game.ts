import raw from "../data/puzzles.json";
import type { Puzzle } from "../types";
import { daysBetween, istDateString } from "./dates";
import { DAILY_COUNT } from "./scoring";
import { seededOrder } from "./shuffle";

export const PUZZLES = raw as unknown as Puzzle[];

/** First day (India time) that Mission #001 starts. Set VITE_START_DATE=YYYY-MM-DD for launch. */
export const START_DATE: string = import.meta.env.VITE_START_DATE || __BUILD_DATE__;

export type Today = { status: "live"; n: number; date: string };

/** Always returns a live daily mission number (1, 2, 3...) and IST date string. */
export function getToday(now: number = Date.now()): Today {
  const date = istDateString(now);
  const d = daysBetween(START_DATE, date);
  return { status: "live", n: Math.max(1, d + 1), date };
}

export function getMissionNumber(dateYmd: string): number {
  return Math.max(1, daysBetween(START_DATE, dateYmd) + 1);
}

/**
 * Deterministic daily deck of 10 unique puzzles for a given IST date.
 * Cycles smoothly across all 30 cases so every day feels fresh and balanced.
 */
export function getDailyPuzzleIds(dateYmd: string = istDateString()): number[] {
  const missionNo = getMissionNumber(dateYmd);
  const cycleIndex = Math.floor((missionNo - 1) / 3);
  const slotInCycle = (missionNo - 1) % 3;
  const order = seededOrder(PUZZLES.length, 2026 + cycleIndex * 97);
  const start = slotInCycle * DAILY_COUNT;
  return order.slice(start, start + DAILY_COUNT).map((idx) => PUZZLES[idx].id);
}

export function getDailyPuzzles(dateYmd: string = istDateString()): Puzzle[] {
  return getDailyPuzzleIds(dateYmd)
    .map((id) => getPuzzle(id))
    .filter((p): p is Puzzle => Boolean(p));
}

export function getPuzzle(id: number): Puzzle | undefined {
  return PUZZLES.find((p) => p.id === id);
}

/** All 30 archive files are open for practice; today's 10 form the ranked daily mission. */
export function isUnlocked(id: number): boolean {
  return PUZZLES.some((p) => p.id === id);
}
