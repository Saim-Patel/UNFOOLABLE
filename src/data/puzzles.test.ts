import { describe, expect, it } from "vitest";
import puzzles from "./puzzles.json";

type P = (typeof puzzles)[number];

describe("puzzle data", () => {
  it("has 30 numbered cases", () => {
    expect(puzzles).toHaveLength(30);
    puzzles.forEach((p: P, i: number) => expect(p.id).toBe(i + 1));
  });
  it("has five claims, one valid lie index, and a source for each case", () => {
    for (const p of puzzles as P[]) {
      expect(p.claims).toHaveLength(5);
      expect(p.lie).toBeGreaterThanOrEqual(0);
      expect(p.lie).toBeLessThan(5);
      expect(p.source.url).toMatch(/^https:\/\//);
      expect(p.truth.length).toBeGreaterThan(10);
      expect(p.lesson.length).toBeGreaterThan(5);
      expect(p.difficulty).toBeGreaterThanOrEqual(1);
      expect(p.difficulty).toBeLessThanOrEqual(5);
    }
  });
  it("has three interrogation questions that point at distinct claims", () => {
    for (const p of puzzles as P[]) {
      expect(p.interrogation).toHaveLength(3);
      const claims = p.interrogation.map((q) => q.claim).filter((c): c is number => c !== null);
      expect(new Set(claims).size).toBe(claims.length);
      claims.forEach((c) => expect(c).toBeGreaterThanOrEqual(0));
      claims.forEach((c) => expect(c).toBeLessThan(5));
    }
  });
  it("has three proof options with a valid correct index", () => {
    for (const p of puzzles as P[]) {
      expect(p.proof.options).toHaveLength(3);
      expect(p.proof.correct).toBeGreaterThanOrEqual(0);
      expect(p.proof.correct).toBeLessThan(3);
    }
  });
  it("does not repeat the lie claim as a true claim", () => {
    for (const p of puzzles as P[]) {
      expect(new Set(p.claims).size).toBe(5);
    }
  });
  it("does not leave the lie in the same slot every time", () => {
    const slots = new Set((puzzles as P[]).map((p) => p.lie));
    expect(slots.size).toBe(5);
  });
});
