import { useState } from "react";
import { DifficultyDots, NextCaseCountdown, Stamp } from "../components/bits";
import { prettyDate } from "../lib/dates";
import { PUZZLES, getPuzzle, getToday } from "../lib/game";
import { go } from "../lib/route";
import { rankFor } from "../lib/scoring";
import { bestScore, getNickname, isValidNickname, loadAttempt, setNickname, totalPoints } from "../lib/storage";

export function Home() {
  const today = getToday();
  const total = totalPoints();
  const personalBest = bestScore();
  const { rank, next, progress } = rankFor(total);
  const [nick, setNick] = useState(getNickname());
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(nick);

  const saveNick = () => {
    if (setNickname(draft)) {
      setNick(draft.trim().replace(/\s+/g, " "));
      setEditing(false);
    }
  };

  let caseCard: React.ReactNode;
  if (today.status === "before") {
    caseCard = (
      <div className="file-card p-6 text-center">
        <span className="file-tab">Sealed</span>
        <p className="mt-2 font-type text-2xl">The first case opens on {prettyDate(today.startsOn)}.</p>
        <p className="mt-2 text-sm text-paperdim">Come back then. One new case every day at midnight, India time.</p>
      </div>
    );
  } else if (today.status === "after") {
    caseCard = (
      <div className="file-card p-6 text-center">
        <span className="file-tab">Archive</span>
        <p className="mt-2 font-type text-2xl">All {PUZZLES.length} cases are open.</p>
        <p className="mt-2 text-sm text-paperdim">New case files are being prepared. Practise on the archive meanwhile.</p>
        <button className="btn-primary mt-4 w-full" onClick={() => go("/archive")}>
          Open the archive
        </button>
      </div>
    );
  } else {
    const puzzle = getPuzzle(today.n)!;
    const attempt = loadAttempt(today.n);
    const inProgress = attempt && !attempt.finished;
    const done = attempt?.finished;
    caseCard = (
      <div className="file-card p-6">
        <span className="file-tab">Today’s case</span>
        <div className="mt-2 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-paperdim">
          <span>
            Case file #{String(puzzle.id).padStart(2, "0")} · {puzzle.category}
          </span>
          <DifficultyDots level={puzzle.difficulty} />
        </div>
        {done ? (
          <div className="mt-5 text-center">
            <Stamp caught={attempt!.caught === true} />
            <p className="mt-4 font-type text-4xl">{attempt!.caught ? `+${attempt!.points}` : "0"}</p>
            <p className="mt-2 text-sm text-paperdim">
              Next case in <NextCaseCountdown />
            </p>
            <button className="btn-ghost mt-4 w-full" onClick={() => go(`/case/${puzzle.id}`)}>
              See your result and share
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-[15px] leading-relaxed text-paper/90">
              An AI was asked: <span className="text-paper">“{puzzle.asked}”</span>
            </p>
            <p className="mt-2 text-sm text-paperdim">Five claims. One lie. Thirty seconds.</p>
            <button className="btn-primary mt-5 w-full" onClick={() => go(`/case/${puzzle.id}`)}>
              {inProgress ? "Resume case (clock is running)" : "Open today’s case"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <div className="pb-7 pt-4 text-center">
        <p className="text-[11px] uppercase tracking-[0.35em] text-paperdim">A daily case file</p>
        <h1 className="mt-2 font-type text-5xl tracking-wide sm:text-6xl">UNFOOLABLE</h1>
        <p className="mx-auto mt-4 max-w-sm text-[15px] leading-relaxed text-paper/85">
          AI sounds sure. It always does.
          <br />
          Can you catch the lie before the clock runs out?
        </p>
      </div>

      {caseCard}

      <section className="file-card mt-6 p-4">
        <span className="file-tab">Your file</span>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <p className="font-type text-3xl">{rank.label}</p>
          <div className="text-right text-sm text-paperdim">
            <p>{total} pts total</p>
            <p className="mt-1">Personal best: <span className="text-amber2">{personalBest} pts</span></p>
          </div>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded bg-paper/10">
          <div className="h-full bg-amber2" style={{ width: `${progress * 100}%` }} />
        </div>
        {next && (
          <p className="mt-1 text-xs text-paperdim">
            {next.min - total} pts to {next.label}
          </p>
        )}
        <div className="mt-4 border-t border-paper/10 pt-3 text-sm">
          {editing ? (
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                maxLength={20}
                aria-label="Your alias"
                className="min-w-0 flex-1 rounded border border-paper/30 bg-black/40 px-3 py-2 outline-none focus:border-amber2"
              />
              <button className="btn-primary !px-4 !py-2" onClick={saveNick} disabled={!isValidNickname(draft)}>
                Save
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span>
                <span className="text-paperdim">Alias: </span>
                {nick}
              </span>
              <button
                className="text-amber2 underline underline-offset-4"
                onClick={() => {
                  setDraft(nick);
                  setEditing(true);
                }}
              >
                Change
              </button>
            </div>
          )}
          {editing && !isValidNickname(draft) && <p className="mt-1 text-xs text-paperdim">2 to 20 letters, numbers, spaces, dots, dashes or underscores.</p>}
        </div>
      </section>

      <nav className="mt-6 grid grid-cols-3 gap-3">
        <button className="btn-ghost !px-2" onClick={() => go("/how")}>
          How to play
        </button>
        <button className="btn-ghost !px-2" onClick={() => go("/archive")}>
          Archive
        </button>
        <button className="btn-ghost !px-2" onClick={() => go("/board")}>
          Ranks
        </button>
      </nav>
    </div>
  );
}
