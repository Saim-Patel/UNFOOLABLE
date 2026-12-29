import { useState } from "react";
import { NextCaseCountdown, OrbitTracker } from "../components/bits";
import { getToday } from "../lib/game";
import { go } from "../lib/route";
import { DAILY_COUNT, MAX_DAILY_LY, formatLy, rankFor } from "../lib/scoring";
import {
  bestLy,
  currentStreak,
  getNickname,
  getOrCreateMission,
  isValidNickname,
  setNickname,
  totalLy,
  totalPoints,
} from "../lib/storage";

export function Home() {
  const today = getToday();
  const mission = getOrCreateMission(today.date);
  const completedCount = Object.values(mission.attempts).filter((a) => a.finished).length;
  const inProgress = !mission.finished && completedCount > 0;
  const pts = totalPoints();
  const ly = totalLy();
  const best = bestLy();
  const streak = currentStreak(today.date);
  const { rank, next, progress } = rankFor(pts);

  const [nick, setNick] = useState(getNickname());
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(nick);

  const saveNick = () => {
    if (setNickname(draft)) {
      setNick(draft.trim().replace(/\s+/g, " "));
      setEditing(false);
    }
  };

  return (
    <div className="animate-rise">
      {/* Hero */}
      <div className="pb-8 pt-6 text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 animate-float items-center justify-center rounded-full border border-cyan2/30 bg-gradient-to-br from-cyan-500/20 via-violet-500/15 to-amber-500/10 shadow-[0_0_40px_rgba(56,189,248,0.28)]">
          <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden="true">
            <ellipse
              cx="32"
              cy="32"
              rx="24"
              ry="9"
              transform="rotate(-22 32 32)"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              opacity="0.85"
            />
            <circle cx="32" cy="32" r="10" fill="url(#planetGrad)" />
            <circle cx="48" cy="21" r="2.8" fill="#fbbf24" />
            <defs>
              <radialGradient id="planetGrad" cx="35%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#e0f2fe" />
                <stop offset="55%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#6366f1" />
              </radialGradient>
            </defs>
          </svg>
        </div>

        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.35em] text-cyan2">
          Daily Deep-Space Mission · #{String(mission.missionNo).padStart(3, "0")}
        </p>
        <h1 className="glow-text mt-3 font-display text-4xl font-black tracking-[0.08em] sm:text-6xl">
          UNFOOLABLE
        </h1>
        <p className="mx-auto mt-4 max-w-md text-[15px] leading-relaxed text-paper/80">
          Ten AI transmissions. Five claims each. One lie.
          <br />
          Spot the deception to fly up to <span className="font-semibold text-amber2">{formatLy(MAX_DAILY_LY)}</span>.
        </p>
      </div>

      {/* Primary Daily Mission Card */}
      <section className="file-card overflow-hidden p-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <span className="file-tab">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan2" />
            {mission.finished ? "Mission Complete" : inProgress ? "Flight In Progress" : "Ready For Launch"}
          </span>
          <span className="font-mono text-xs text-paperdim">
            {completedCount}/{DAILY_COUNT} transmissions
          </span>
        </div>

        <OrbitTracker
          puzzleIds={mission.puzzleIds}
          attempts={mission.attempts}
          currentIndex={mission.currentIndex}
        />

        {mission.finished ? (
          <div className="mt-6 text-center">
            <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-paperdim">Distance Reached</p>
            <p className="glow-text mt-1 font-display text-5xl font-black">{formatLy(mission.totalLy)}</p>
            <p className="mt-2 font-mono text-xs text-paperdim">
              {mission.totalPoints}/1,000 pts · {mission.caughtCount}/{DAILY_COUNT} lies caught
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button className="btn-primary flex-1" onClick={() => go("/mission")}>
                View Debrief & Share
              </button>
              <button className="btn-ghost flex-1" onClick={() => go("/archive")}>
                Practice Archive
              </button>
            </div>
            <p className="mt-4 font-mono text-xs text-paperdim">
              Next mission launches in <NextCaseCountdown />
            </p>
          </div>
        ) : (
          <div className="mt-6">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <p className="font-display text-xl font-bold text-paper">{DAILY_COUNT}</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-paperdim">Cases</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <p className="font-display text-xl font-bold text-cyan2">30s</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-paperdim">Per Case</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/25 p-3">
                <p className="font-display text-xl font-bold text-amber2">10k</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-paperdim">Max ly</p>
              </div>
            </div>

            <button className="btn-primary mt-5 w-full !py-3.5 !text-sm" onClick={() => go("/mission")}>
              {inProgress ? `Resume Transmission ${String(completedCount + 1).padStart(2, "0")}/10` : "Launch Daily Mission"}
            </button>

            <p className="mt-3 text-center font-mono text-[11px] text-paperdim">
              Next rotation in <NextCaseCountdown />
            </p>
          </div>
        )}
      </section>

      {/* Pilot Telemetry */}
      <section className="file-card mt-5 p-5">
        <div className="flex items-center justify-between">
          <span className="file-tab">Pilot Telemetry</span>
          {streak > 0 && (
            <span className="rounded-full border border-amber2/35 bg-amber2/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber2">
              {streak}-day streak
            </span>
          )}
        </div>

        <div className="mt-4 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-paperdim">Rank</p>
            <p className="mt-0.5 font-display text-2xl font-bold text-paper">{rank.label}</p>
          </div>
          <div className="text-right font-mono text-xs text-paperdim">
            <p className="text-paper">{formatLy(ly)} total</p>
            <p className="mt-0.5">
              Best: <span className="text-amber2">{formatLy(best)}</span>
            </p>
          </div>
        </div>

        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan2 via-violet2 to-amber2 transition-all duration-500"
            style={{ width: `${Math.max(4, progress * 100)}%` }}
          />
        </div>
        {next && (
          <p className="mt-1.5 font-mono text-[11px] text-paperdim">
            {(next.min - pts).toLocaleString("en-US")} pts to {next.label}
          </p>
        )}

        <div className="mt-4 border-t border-white/10 pt-3 text-sm">
          {editing ? (
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={20}
                aria-label="Your callsign"
                className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/40 px-3 py-2 font-mono text-xs outline-none focus:border-cyan2"
              />
              <button className="btn-primary !px-4 !py-2" onClick={saveNick} disabled={!isValidNickname(draft)}>
                Save
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs">
                <span className="text-paperdim">Callsign: </span>
                <span className="text-paper">{nick}</span>
              </span>
              <button
                className="font-mono text-xs text-cyan2 underline underline-offset-4 hover:text-paper"
                onClick={() => {
                  setDraft(nick);
                  setEditing(true);
                }}
              >
                Edit
              </button>
            </div>
          )}
          {editing && !isValidNickname(draft) && (
            <p className="mt-1 font-mono text-[11px] text-paperdim">
              2 to 20 letters, numbers, spaces, dots, dashes or underscores.
            </p>
          )}
        </div>
      </section>

      {/* Nav */}
      <nav className="mt-5 grid grid-cols-3 gap-3">
        <button className="btn-ghost !px-2" onClick={() => go("/how")}>
          How to play
        </button>
        <button className="btn-ghost !px-2" onClick={() => go("/archive")}>
          Archive (30)
        </button>
        <button className="btn-ghost !px-2" onClick={() => go("/board")}>
          Ranks
        </button>
      </nav>
    </div>
  );
}
