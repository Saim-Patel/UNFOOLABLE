import { describe, expect, it } from "vitest";
import {
  DAILY_COUNT,
  MAX_CASE_POINTS,
  MAX_DAILY_LY,
  RANKS,
  effectiveCatchRate,
  rankFor,
  scoreAttempt,
  tierFor,
  tierForPoints,
} from "./scoring";

describe("effectiveCatchRate", () => {
  it("falls back to the difficulty prior with no players", () => {
    expect(effectiveCatchRate(3, 0, 0)).toBeCloseTo(0.5);
    expect(effectiveCatchRate(5, 0, 0)).toBeCloseTo(0.2);
  });
  it("moves toward real data as plays grow", () => {
    const early = effectiveCatchRate(1, 10, 0);
    const later = effectiveCatchRate(1, 1000, 0);
    expect(early).toBeCloseTo(0.4);
    expect(later).toBeLessThan(0.01);
  });
  it("ignores impossible counts", () => {
    expect(effectiveCatchRate(3, 5, 99)).toBeLessThanOrEqual(1);
    expect(effectiveCatchRate(3, -5, -2)).toBeCloseTo(0.5);
  });
});

describe("tierFor / tierForPoints", () => {
  it("maps catch rates to space tiers", () => {
    expect(tierFor(0.9).key).toBe("low");
    expect(tierFor(0.5).key).toBe("solar");
    expect(tierFor(0.3).key).toBe("nebula");
    expect(tierFor(0.05).key).toBe("quasar");
  });
  it("maps 0-100 points to Krillion-style space tiers", () => {
    expect(tierForPoints(0).key).toBe("lost");
    expect(tierForPoints(20).key).toBe("low");
    expect(tierForPoints(40).key).toBe("lunar");
    expect(tierForPoints(58).key).toBe("solar");
    expect(tierForPoints(72).key).toBe("nebula");
    expect(tierForPoints(82).key).toBe("horizon");
    expect(tierForPoints(96).key).toBe("quasar");
  });
});

describe("scoreAttempt", () => {
  const base = { secondsLeft: 20, usedInterrogation: false, proofCorrect: false, catchRate: 0.5 };
  it("scores zero when the lie was missed", () => {
    const res = scoreAttempt({ ...base, caught: false });
    expect(res.total).toBe(0);
    expect(res.ly).toBe(0);
    expect(res.tier.key).toBe("lost");
  });
  it("calculates Krillion-scaled points (0-100) and light-years (0-1,000)", () => {
    const b = scoreAttempt({ ...base, caught: true, proofCorrect: true });
    expect(b.base).toBe(35);
    expect(b.rarityBonus).toBe(18);
    expect(b.speed).toBe(10);
    expect(b.proof).toBe(15);
    expect(b.total).toBe(78);
    expect(b.ly).toBe(780);
  });
  it("takes 20% of catch and rarity points when interrogating", () => {
    const b = scoreAttempt({ ...base, caught: true, usedInterrogation: true });
    expect(b.interrogationPenalty).toBe(-11);
    expect(b.total).toBe(35 + 18 - 11 + 10);
  });
  it("rewards rarer catches with more light-years", () => {
    const common = scoreAttempt({ ...base, caught: true, catchRate: 0.9 }).ly;
    const rare = scoreAttempt({ ...base, caught: true, catchRate: 0.05 }).ly;
    expect(rare).toBeGreaterThan(common);
  });
  it("caps daily mission at 10 cases and 10,000 ly", () => {
    const max = scoreAttempt({ caught: true, secondsLeft: 999, usedInterrogation: false, proofCorrect: true, catchRate: 0 });
    expect(max.total).toBeLessThanOrEqual(MAX_CASE_POINTS);
    expect(max.ly).toBeLessThanOrEqual(1000);
    expect(DAILY_COUNT).toBe(10);
    expect(MAX_DAILY_LY).toBe(10000);
  });
});

describe("rankFor", () => {
  it("starts at Cadet and climbs to Unfoolable", () => {
    expect(rankFor(0).rank.label).toBe("Cadet");
    expect(rankFor(600).rank.label).toBe("Pilot");
    expect(rankFor(2000).rank.label).toBe("Navigator");
    expect(rankFor(12000).rank.label).toBe("Unfoolable");
    expect(rankFor(12000).next).toBeNull();
  });
  it("has ascending thresholds", () => {
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].min).toBeGreaterThan(RANKS[i - 1].min);
  });
});
