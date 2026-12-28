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

export interface Tier {
  key: "obvious" | "sharp" | "rare" | "unfoolable";
  label: string;
}

export interface Breakdown {
  base: number;
  rarityBonus: number;
  interrogationPenalty: number;
  speed: number;
  proof: number;
  total: number;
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
  breakdown: Breakdown | null;
  plays: number;
  submitted: boolean;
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
