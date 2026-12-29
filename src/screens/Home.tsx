import { useState } from "react";
import { NextCaseCountdown, OrbitTracker } from "../components/bits";
import { getToday } from "../lib/game";
import { go } from "../lib/route";
import { DAILY_COUNT, formatLy, rankFor } from "../lib/scoring";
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
  const { rank } = rankFor(pts);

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
    <div className="animate-rise pt-6 sm:pt-10">
      {/* Minimal Krillion-style centered hero */}
      <div className="text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-paperdim">
          Mission #{String(mission.missionNo).padStart(3, "0")}
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-paper sm:text-5xl">
          Spot the AI’s lie.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-paperdim">
          {DAILY_COUNT} daily questions. Five claims each. One is false. Fly up to 10,000 light-years.
        </p>
      </div>

      {/* Action block */}
      <div className="surface mt-8 p-6">
        <div className="mb-3 flex items-center justify-between font-mono text-xs text-paperdim">
          <span>{mission.finished ? "Today complete" : `${completedCount} of ${DAILY_COUNT} done`}</span>
          <span>{formatLy(mission.totalLy)}</span>
        </div>

        <OrbitTracker
          puzzleIds={mission.puzzleIds}
          attempts={mission.attempts}
          currentIndex={mission.currentIndex}
        />

        {mission.finished ? (
          <div className="mt-6 text-center">
            <p className="font-mono text-4xl font-medium tracking-tight text-paper">
              {formatLy(mission.totalLy)}
            </p>
            <p className="mt-1 text-xs text-paperdim">
              {mission.caughtCount} of {DAILY_COUNT} caught · {mission.totalPoints}/1,000 pts
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button className="btn-primary flex-1" onClick={() => go("/mission")}>
                See results & share
              </button>
              <button className="btn-ghost flex-1" onClick={() => go("/archive")}>
                Practice archive
              </button>
            </div>
            <p className="mt-4 text-xs text-paperdim">
              Next mission in <NextCaseCountdown />
            </p>
          </div>
        ) : (
          <div className="mt-6">
            <button className="btn-primary w-full py-3.5 text-[15px]" onClick={() => go("/mission")}>
              {inProgress ? `Continue (${completedCount + 1}/${DAILY_COUNT})` : "Play today’s mission"}
            </button>
            <p className="mt-3 text-center text-xs text-paperdim">
              30 seconds per question · Next set in <NextCaseCountdown />
            </p>
          </div>
        )}
      </div>

      {/* Clean horizontal hairline stats (no boxy cards) */}
      <div className="mt-8 grid grid-cols-3 divide-x divide-line border-y border-line py-4 text-center">
        <div>
          <p className="font-mono text-base font-medium text-paper">{formatLy(ly)}</p>
          <p className="mt-0.5 text-[11px] text-paperdim">Total</p>
        </div>
        <div>
          <p className="font-mono text-base font-medium text-paper">{formatLy(best)}</p>
          <p className="mt-0.5 text-[11px] text-paperdim">Best</p>
        </div>
        <div>
          <p className="font-mono text-base font-medium text-paper">{streak}d</p>
          <p className="mt-0.5 text-[11px] text-paperdim">Streak</p>
        </div>
      </div>

      {/* Subtle footer identity row */}
      <div className="mt-5 flex items-center justify-between text-xs text-paperdim">
        <span>Rank: <span className="text-paper">{rank.label}</span></span>
        {editing ? (
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={20}
              aria-label="Your name"
              className="w-32 rounded-lg border border-line bg-coal px-2.5 py-1 text-xs text-paper outline-none focus:border-amber2"
            />
            <button
              className="font-semibold text-amber2 disabled:opacity-40"
              onClick={saveNick}
              disabled={!isValidNickname(draft)}
            >
              Save
            </button>
          </div>
        ) : (
          <button
            className="hover:text-paper"
            onClick={() => {
              setDraft(nick);
              setEditing(true);
            }}
          >
            {nick} <span className="underline underline-offset-2">edit</span>
          </button>
        )}
      </div>
    </div>
  );
}
