import type { BoardRow, Stats } from "../types";

const BASE = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** True when the Supabase backend is configured. Without it the game runs in local-only mode. */
export const backendEnabled = Boolean(BASE && KEY);

async function call(path: string, init: RequestInit = {}, timeoutMs = 5000): Promise<Response | null> {
  if (!backendEnabled) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(`${BASE}/rest/v1/${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: {
        apikey: KEY as string,
        Authorization: `Bearer ${KEY}`,
        "Content-Type": "application/json",
        ...(init.headers ?? {}),
      },
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchStats(puzzleId: number): Promise<Stats | null> {
  const res = await call(`puzzle_stats?puzzle_id=eq.${puzzleId}&select=plays,caught`);
  if (!res || !res.ok) return null;
  const rows = (await res.json()) as Stats[];
  return rows[0] ?? { plays: 0, caught: 0 };
}

export interface SubmitPayload {
  puzzle_id: number;
  device_id: string;
  nickname: string;
  caught: boolean;
  used_interrogation: boolean;
  seconds_left: number;
  proof_correct: boolean;
  points: number;
  played_on: string;
}

const inflight = new Map<number, Promise<boolean>>();

/** Returns true when the result is stored (a duplicate counts as stored). Concurrent calls share one request. */
export function submitResult(p: SubmitPayload): Promise<boolean> {
  const existing = inflight.get(p.puzzle_id);
  if (existing) return existing;
  const request = (async () => {
    const res = await call("results", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(p),
    });
    if (!res) return false;
    return res.ok || res.status === 409;
  })().finally(() => {
    inflight.delete(p.puzzle_id);
  });
  inflight.set(p.puzzle_id, request);
  return request;
}

export async function fetchCaseBoard(puzzleId: number, limit = 10): Promise<BoardRow[] | null> {
  const res = await call(
    `leaderboard_case?puzzle_id=eq.${puzzleId}&select=nickname,points&order=points.desc&limit=${limit}`,
  );
  if (!res || !res.ok) return null;
  return (await res.json()) as BoardRow[];
}

export async function fetchAllTimeBoard(limit = 25): Promise<BoardRow[] | null> {
  const res = await call(`leaderboard_alltime?select=nickname,points,cases&order=points.desc&limit=${limit}`);
  if (!res || !res.ok) return null;
  return (await res.json()) as BoardRow[];
}
