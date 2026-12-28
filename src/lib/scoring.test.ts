import { describe, expect, it } from "vitest";
import { RANKS, effectiveCatchRate, rankFor, scoreAttempt, tierFor } from "./scoring";

describe("effectiveCatchRate", () => {
  it("falls back to the difficulty prior with no players", () => {
    expect(effectiveCatchRate(3, 0, 0)).toBeCloseTo(0.5);
    expect(effectiveCatchRate(5, 0, 0)).toBeCloseTo(0.2);
  });
  it("moves toward real data as plays grow", () => {
    const early = effectiveCatchRate(1, 10, 0); // prior .8, real 0
    const later = effectiveCatchRate(1, 1000, 0);
    expect(early).toBeCloseTo(0.4);
    expect(later).toBeLessThan(0.01);
  });
  it("ignores impossible counts", () => {
    expect(effectiveCatchRate(3, 5, 99)).toBeLessThanOrEqual(1);
    expect(effectiveCatchRate(3, -5, -2)).toBeCloseTo(0.5);
  });
});

describe("tierFor", () => {
  it("maps catch rates to tiers", () => {
    expect(tierFor(0.9).key).toBe("obvious");
    expect(tierFor(0.5).key).toBe("sharp");
    expect(tierFor(0.2).key).toBe("rare");
    expect(tierFor(0.05).key).toBe("unfoolable");
  });
});

describe("scoreAttempt", () => {
  const base = { secondsLeft: 20, usedInterrogation: false, proofCorrect: false, catchRate: 0.5 };
  it("scores zero when the lie was missed", () => {
    expect(scoreAttempt({ ...base, caught: false }).total).toBe(0);
  });
  it("adds rarity, speed and proof", () => {
    const b = scoreAttempt({ ...base, caught: true, proofCorrect: true });
    expect(b.base).toBe(100);
    expect(b.rarityBonus).toBe(75);
    expect(b.speed).toBe(20);
    expect(b.proof).toBe(50);
    expect(b.total).toBe(245);
  });
  it("takes 20% of catch and rarity points for interrogating", () => {
    const b = scoreAttempt({ ...base, caught: true, usedInterrogation: true });
    expect(b.interrogationPenalty).toBe(-35);
    expect(b.total).toBe(100 + 75 - 35 + 20);
  });
  it("rewards rarer catches with more points", () => {
    const common = scoreAttempt({ ...base, caught: true, catchRate: 0.9 }).total;
    const rare = scoreAttempt({ ...base, caught: true, catchRate: 0.05 }).total;
    expect(rare).toBeGreaterThan(common);
  });
  it("never exceeds the server-side limit of 400", () => {
    const max = scoreAttempt({ caught: true, secondsLeft: 999, usedInterrogation: false, proofCorrect: true, catchRate: 0 });
    expect(max.speed).toBe(30);
    expect(max.total).toBeLessThanOrEqual(400);
  });
});

describe("rankFor", () => {
  it("starts at Gullible and climbs", () => {
    expect(rankFor(0).rank.label).toBe("Gullible");
    expect(rankFor(300).rank.label).toBe("Skeptic");
    expect(rankFor(2600).rank.label).toBe("Detective");
    expect(rankFor(10_000).rank.label).toBe("Unfoolable");
    expect(rankFor(10_000).next).toBeNull();
  });
  it("has ascending thresholds", () => {
    for (let i = 1; i < RANKS.length; i++) expect(RANKS[i].min).toBeGreaterThan(RANKS[i - 1].min);
  });
});
