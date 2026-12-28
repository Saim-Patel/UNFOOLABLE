import { DifficultyDots, Stamp } from "../components/bits";
import { PUZZLES, getToday, isUnlocked } from "../lib/game";
import { go } from "../lib/route";
import { loadAttempt } from "../lib/storage";

export function Archive() {
  const today = getToday();
  return (
    <div className="animate-rise">
      <h2 className="font-type text-4xl">Case archive</h2>
      <p className="mt-2 text-sm text-paperdim">
        Cases you missed can be practised here. Practice runs earn no points and are not ranked.
      </p>
      <ul className="mt-6 space-y-3">
        {PUZZLES.map((p) => {
          const unlocked = isUnlocked(p.id, today);
          const attempt = loadAttempt(p.id);
          const isToday = today.status === "live" && today.n === p.id;
          return (
            <li key={p.id}>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => go(`/case/${p.id}`)}
                className="file-card flex w-full items-center justify-between gap-3 p-3 text-left transition enabled:hover:border-paper/40 disabled:opacity-35"
              >
                <span>
                  <span className="block text-[11px] uppercase tracking-[0.2em] text-paperdim">
                    #{String(p.id).padStart(2, "0")} · {p.category}
                    {isToday && <span className="ml-2 text-amber2">today</span>}
                  </span>
                  <span className="mt-1 block text-sm">{unlocked ? p.asked : "Sealed"}</span>
                  {unlocked && (
                    <span className="mt-2 block">
                      <DifficultyDots level={p.difficulty} />
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-right text-xs">
                  {attempt?.finished ? (
                    <span className="inline-block origin-center scale-90">
                      <Stamp caught={attempt.caught === true} small />
                      <span className="mt-1 block text-paperdim">{attempt.points} pts</span>
                    </span>
                  ) : unlocked ? (
                    <span className="text-amber2">{isToday ? "play" : "practise"}</span>
                  ) : (
                    <span className="text-paperdim">locked</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
