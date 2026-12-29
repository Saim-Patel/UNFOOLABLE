import type { Attempt, DailyMission } from "../types";
import { daysBetween, istDateString } from "./dates";
import { getDailyPuzzleIds, getMissionNumber } from "./game";

const memory = new Map<string, string>();

function getItem(key: string): string | null {
  try {
    const v = window.localStorage.getItem(key);
    if (v !== null) return v;
  } catch {
    /* storage unavailable, fall through to memory */
  }
  return memory.get(key) ?? null;
}

function setItem(key: string, value: string): void {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore, memory copy is kept */
  }
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => (c === "x" ? hex() : ((Math.random() * 4) | 8).toString(16)));
}

export function getDeviceId(): string {
  let id = getItem("unf.device");
  if (!id) {
    id = uuid();
    setItem("unf.device", id);
  }
  return id;
}

const NICK_RE = /^[\p{L}\p{N} _.-]{2,20}$/u;

export function isValidNickname(n: string): boolean {
  return NICK_RE.test(n.trim());
}

export function getNickname(): string {
  let n = getItem("unf.nick");
  if (!n || !isValidNickname(n)) {
    n = `Commander-${Math.floor(1000 + Math.random() * 9000)}`;
    setItem("unf.nick", n);
  }
  return n;
}

export function setNickname(n: string): boolean {
  const clean = n.trim().replace(/\s+/g, " ");
  if (!isValidNickname(clean)) return false;
  setItem("unf.nick", clean);
  return true;
}

function readAttempts(): Record<string, Attempt> {
  try {
    return JSON.parse(getItem("unf.attempts") ?? "{}") as Record<string, Attempt>;
  } catch {
    return {};
  }
}

export function loadAttempt(puzzleId: number): Attempt | null {
  return readAttempts()[String(puzzleId)] ?? null;
}

export function saveAttempt(a: Attempt): void {
  const all = readAttempts();
  all[String(a.puzzleId)] = a;
  setItem("unf.attempts", JSON.stringify(all));
}

export function allAttempts(): Attempt[] {
  return Object.values(readAttempts());
}

function readMissions(): Record<string, DailyMission> {
  try {
    return JSON.parse(getItem("unf.missions") ?? "{}") as Record<string, DailyMission>;
  } catch {
    return {};
  }
}

function writeMissions(all: Record<string, DailyMission>): void {
  setItem("unf.missions", JSON.stringify(all));
}

export function loadMission(dateYmd: string = istDateString()): DailyMission | null {
  return readMissions()[dateYmd] ?? null;
}

export function getOrCreateMission(dateYmd: string = istDateString()): DailyMission {
  const existing = loadMission(dateYmd);
  if (existing) return existing;
  const mission: DailyMission = {
    date: dateYmd,
    missionNo: getMissionNumber(dateYmd),
    puzzleIds: getDailyPuzzleIds(dateYmd),
    attempts: {},
    currentIndex: 0,
    finished: false,
    totalPoints: 0,
    totalLy: 0,
    caughtCount: 0,
    completedAt: null,
  };
  saveMission(mission);
  return mission;
}

export function saveMission(m: DailyMission): void {
  const all = readMissions();
  all[m.date] = m;
  writeMissions(all);
}

export function allMissions(): DailyMission[] {
  return Object.values(readMissions()).sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function totalPoints(): number {
  const missionPts = allMissions().reduce((sum, m) => sum + m.totalPoints, 0);
  if (missionPts > 0) return missionPts;
  return allAttempts().filter((a) => a.finished).reduce((sum, a) => sum + a.points, 0);
}

export function totalLy(): number {
  return totalPoints() * 10;
}

export function bestScore(): number {
  const bestMission = allMissions().reduce((best, m) => Math.max(best, m.totalPoints), 0);
  if (bestMission > 0) return bestMission;
  return allAttempts().filter((a) => a.finished).reduce((best, a) => Math.max(best, a.points), 0);
}

export function bestLy(): number {
  return bestScore() * 10;
}

export function currentStreak(todayYmd: string = istDateString()): number {
  const doneDates = new Set(allMissions().filter((m) => m.finished).map((m) => m.date));
  if (doneDates.size === 0) return 0;
  let streak = 0;
  let cursor = doneDates.has(todayYmd) ? todayYmd : null;
  if (!cursor) {
    // Check if yesterday was completed so streak isn't broken before today's run.
    const sorted = Array.from(doneDates).sort().reverse();
    if (sorted.length > 0 && daysBetween(sorted[0], todayYmd) === 1) cursor = sorted[0];
    else return 0;
  }
  const sorted = Array.from(doneDates).sort().reverse();
  let prev = cursor;
  for (const d of sorted) {
    if (d > prev) continue;
    if (d === prev) {
      streak++;
      continue;
    }
    if (daysBetween(d, prev) === 1) {
      streak++;
      prev = d;
    } else {
      break;
    }
  }
  return streak;
}
