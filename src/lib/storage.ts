import type { Attempt } from "../types";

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
    n = `Rookie-${Math.floor(1000 + Math.random() * 9000)}`;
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

export function totalPoints(): number {
  return allAttempts().filter((a) => a.finished).reduce((sum, a) => sum + a.points, 0);
}

/** Highest score from any completed case, saved with the player's local attempts. */
export function bestScore(): number {
  const completed = allAttempts().filter((a) => a.finished);
  return completed.reduce((best, attempt) => Math.max(best, attempt.points), 0);
}
