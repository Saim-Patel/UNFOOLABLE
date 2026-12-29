export interface Puzzle {
  id: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  category: string;
  asked: string;
  claims: string[];
  lie: number;
  truth: string;
  lesson: string;
  source: { label: string; url: string };
  interrogation: { claim: number | null; q: string; a: string }[];
  proof: { options: string[]; correct: number };
}

export type TierKey =
  | "lost"
  | "low"
  | "lunar"
  | "solar"
  | "nebula"
  | "horizon"
  | "quasar";

export interface Tier {
  key: TierKey;
  label: string;
  emoji: string;
  color: string;
}

export interface Breakdown {
  base: number;
  rarityBonus: number;
  interrogationPenalty: number;
  speed: number;
  proof: number;
  total: number;
  ly: number;
  catchRate: number;
  tier: Tier;
}

export interface Attempt {
  puzzleId: number;
  startedAt: number;
  asked: number | null;
  selected: number | null;
  accusedAt: number | null;
  caught: boolean | null;
  secondsLeft: number;
  proofChoice: number | null;
  proofSkipped: boolean;
  proofCorrect: boolean;
  finished: boolean;
  timedOut: boolean;
  points: number;
  ly: number;
  breakdown: Breakdown | null;
  plays: number;
  submitted: boolean;
}

export interface DailyMission {
  date: string;
  missionNo: number;
  puzzleIds: number[];
  attempts: Record<number, Attempt>;
  currentIndex: number;
  finished: boolean;
  totalPoints: number;
  totalLy: number;
  caughtCount: number;
  completedAt: number | null;
}

export interface Stats {
  plays: number;
  caught: number;
}

export interface BoardRow {
  nickname: string;
  points: number;
  cases?: number;
}
