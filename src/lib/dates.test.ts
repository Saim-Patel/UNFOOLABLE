import { describe, expect, it } from "vitest";
import { daysBetween, formatCountdown, istDateString, msUntilNextIstMidnight } from "./dates";

describe("dates (India time)", () => {
  it("uses the Indian calendar date", () => {
    // 2026-12-27 19:00 UTC is already 2026-12-28 00:30 in India
    expect(istDateString(Date.parse("2026-12-27T19:00:00Z"))).toBe("2026-12-28");
    expect(istDateString(Date.parse("2026-12-27T18:29:00Z"))).toBe("2026-12-27");
  });
  it("counts days between dates", () => {
    expect(daysBetween("2026-12-28", "2026-12-28")).toBe(0);
    expect(daysBetween("2026-12-28", "2027-01-03")).toBe(6);
    expect(daysBetween("2027-01-03", "2026-12-28")).toBe(-6);
  });
  it("counts down to the next IST midnight", () => {
    const justBefore = Date.parse("2026-12-27T18:29:00Z"); // 23:59 IST
    expect(msUntilNextIstMidnight(justBefore)).toBe(60_000);
    const justAfter = Date.parse("2026-12-27T18:30:00Z"); // 00:00 IST
    expect(msUntilNextIstMidnight(justAfter)).toBe(86_400_000);
  });
  it("formats a countdown", () => {
    expect(formatCountdown(3_661_000)).toBe("01:01:01");
    expect(formatCountdown(-5)).toBe("00:00:00");
  });
});
