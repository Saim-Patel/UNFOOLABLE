import type { Breakdown, Tier, TierKey } from "../types";

export const DAILY_COUNT = 10;
export const ROUND_SECONDS = 30;
export const PROOF_SECONDS = 15;
export const MAX_CASE_POINTS = 100;
export const LY_PER_POINT = 10;
export const MAX_DAILY_POINTS = DAILY_COUNT * MAX_CASE_POINTS; // 1,000 pts
export const MAX_DAILY_LY = MAX_DAILY_POINTS * LY_PER_POINT; // 10,000 ly
export const MIN_PLAYS_FOR_PUBLIC_STAT = 30;

/** What the author expects the catch rate to be, by difficulty (1 easy .. 5 brutal). */
export const PRIOR_CATCH_RATE: Record<number, number> = { 1: 0.8, 2: 0.65, 3: 0.5, 4: 0.35, 5: 0.2 };
/** The prior counts as this many imaginary players, so real data takes over quickly. */
export const PRIOR_WEIGHT = 10;

export const TIERS: Record<TierKey, Tier> = {
  lost: { key: "lost", label: "Lost in Orbit", emoji: "⬛", color: "#334155" },
  low: { key: "low", label: "Low Orbit", emoji: "🟦", color: "#64748b" },
  lunar: { key: "lunar", label: "Lunar Drift", emoji: "🔹", color: "#7da2c4" },
  solar: { key: "solar", label: "Solar Wind", emoji: "🩵", color: "#4ea8b8" },
  nebula: { key: "nebula", label: "Nebula Cut", emoji: "🟪", color: "#8b8cc7" },
  horizon: { key: "horizon", label: "Event Horizon", emoji: "🟧", color: "#e08a4b" },
  quasar: { key: "quasar", label: "One in a Quasar", emoji: "🟨", color: "#f5b841" },
};

export function effectiveCatchRate(difficulty: number, plays = 0, caught = 0): number {
  const prior = PRIOR_CATCH_RATE[difficulty] ?? 0.5;
  const safePlays = Math.max(0, plays);
  const safeCaught = Math.min(Math.max(0, caught), safePlays);
  return (safeCaught + prior * PRIOR_WEIGHT) / (safePlays + PRIOR_WEIGHT);
}

export function tierForPoints(points: number): Tier {
  if (points <= 0) return TIERS.lost;
  if (points >= 90) return TIERS.quasar;
  if (points >= 78) return TIERS.horizon;
  if (points >= 64) return TIERS.nebula;
  if (points >= 50) return TIERS.solar;
  if (points >= 32) return TIERS.lunar;
  return TIERS.low;
}

export function tierFor(catchRate: number): Tier {
  if (catchRate >= 0.7) return TIERS.low;
  if (catchRate >= 0.45) return TIERS.solar;
  if (catchRate >= 0.25) return TIERS.nebula;
  return TIERS.quasar;
}

export interface ScoreInput {
  caught: boolean;
  secondsLeft: number;
  usedInterrogation: boolean;
  proofCorrect: boolean;
  catchRate: number;
}

/** Krillion-scaled scoring: 0-100 points per transmission (0-1,000 light-years). */
export function scoreAttempt(i: ScoreInput): Breakdown {
  if (!i.caught) {
    return {
      base: 0,
      rarityBonus: 0,
      interrogationPenalty: 0,
      speed: 0,
      proof: 0,
      total: 0,
      ly: 0,
      catchRate: i.catchRate,
      tier: TIERS.lost,
    };
  }
  const base = 35;
  const rarityBonus = Math.round(35 * (1 - i.catchRate));
  const subtotal = base + rarityBonus;
  const interrogationPenalty = i.usedInterrogation ? -Math.round(subtotal * 0.2) : 0;
  const clampedSeconds = Math.min(ROUND_SECONDS, Math.max(0, Math.floor(i.secondsLeft)));
  const speed = Math.round((clampedSeconds / ROUND_SECONDS) * 15);
  const proof = i.proofCorrect ? 15 : 0;
  const rawTotal = subtotal + interrogationPenalty + speed + proof;
  const total = Math.min(MAX_CASE_POINTS, Math.max(10, rawTotal));
  const ly = total * LY_PER_POINT;
  const tier = tierForPoints(total);
  return { base, rarityBonus, interrogationPenalty, speed, proof, total, ly, catchRate: i.catchRate, tier };
}

export function formatLy(ly: number): string {
  return `${Math.round(ly).toLocaleString("en-US")} ly`;
}

export interface Rank {
  label: string;
  min: number;
}

export const RANKS: Rank[] = [
  { label: "Cadet", min: 0 },
  { label: "Pilot", min: 500 },
  { label: "Navigator", min: 1500 },
  { label: "Astrophysicist", min: 3500 },
  { label: "Quasar Hunter", min: 6500 },
  { label: "Unfoolable", min: 10000 },
];

export function rankFor(totalPoints: number): { rank: Rank; next: Rank | null; progress: number } {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) if (totalPoints >= RANKS[i].min) idx = i;
  const rank = RANKS[idx];
  const next = RANKS[idx + 1] ?? null;
  const progress = next ? (totalPoints - rank.min) / (next.min - rank.min) : 1;
  return { rank, next, progress: Math.min(1, Math.max(0, progress)) };
}
