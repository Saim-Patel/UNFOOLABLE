import type { Breakdown, Tier } from "../types";

export const ROUND_SECONDS = 30;
export const PROOF_SECONDS = 15;
export const MIN_PLAYS_FOR_PUBLIC_STAT = 30;

/** What the author expects the catch rate to be, by difficulty (1 easy .. 5 brutal). */
export const PRIOR_CATCH_RATE: Record<number, number> = { 1: 0.8, 2: 0.65, 3: 0.5, 4: 0.35, 5: 0.2 };
/** The prior counts as this many imaginary players, so real data takes over quickly. */
export const PRIOR_WEIGHT = 10;

export function effectiveCatchRate(difficulty: number, plays = 0, caught = 0): number {
  const prior = PRIOR_CATCH_RATE[difficulty] ?? 0.5;
  const safePlays = Math.max(0, plays);
  const safeCaught = Math.min(Math.max(0, caught), safePlays);
  return (safeCaught + prior * PRIOR_WEIGHT) / (safePlays + PRIOR_WEIGHT);
}

export function tierFor(catchRate: number): Tier {
  if (catchRate >= 0.7) return { key: "obvious", label: "Obvious" };
  if (catchRate >= 0.4) return { key: "sharp", label: "Sharp Eye" };
  if (catchRate >= 0.15) return { key: "rare", label: "Rare Catch" };
  return { key: "unfoolable", label: "Unfoolable Catch" };
}

export interface ScoreInput {
  caught: boolean;
  secondsLeft: number;
  usedInterrogation: boolean;
  proofCorrect: boolean;
  catchRate: number;
}

export function scoreAttempt(i: ScoreInput): Breakdown {
  const tier = tierFor(i.catchRate);
  if (!i.caught) {
    return { base: 0, rarityBonus: 0, interrogationPenalty: 0, speed: 0, proof: 0, total: 0, catchRate: i.catchRate, tier };
  }
  const base = 100;
  const rarityBonus = Math.round(150 * (1 - i.catchRate));
  const subtotal = base + rarityBonus;
  const interrogationPenalty = i.usedInterrogation ? -Math.round(subtotal * 0.2) : 0;
  const speed = Math.min(ROUND_SECONDS, Math.max(0, Math.floor(i.secondsLeft)));
  const proof = i.proofCorrect ? 50 : 0;
  const total = subtotal + interrogationPenalty + speed + proof;
  return { base, rarityBonus, interrogationPenalty, speed, proof, total, catchRate: i.catchRate, tier };
}

export interface Rank {
  label: string;
  min: number;
}

export const RANKS: Rank[] = [
  { label: "Gullible", min: 0 },
  { label: "Skeptic", min: 200 },
  { label: "Fact-Checker", min: 700 },
  { label: "Detective", min: 1800 },
  { label: "Lie Hunter", min: 4000 },
  { label: "Unfoolable", min: 7500 },
];

export function rankFor(total: number): { rank: Rank; next: Rank | null; progress: number } {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) if (total >= RANKS[i].min) idx = i;
  const rank = RANKS[idx];
  const next = RANKS[idx + 1] ?? null;
  const progress = next ? (total - rank.min) / (next.min - rank.min) : 1;
  return { rank, next, progress: Math.min(1, Math.max(0, progress)) };
}
