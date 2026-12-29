import { DifficultyDots } from "../components/bits";
import { PUZZLES, getToday } from "../lib/game";
import { go } from "../lib/route";
import { getOrCreateMission } from "../lib/storage";

export function Archive() {
  const today = getToday();
  const mission = getOrCreateMission(today.date);
  const dailySet = new Set(mission.puzzleIds);

  return (
    <div className="animate-rise">
      <h2 className="glow-text font-display text-3xl font-black sm:text-4xl">Archive Vault</h2>
      <p className="mt-2 text-sm text-paperdim">
        All 30 verified AI transmissions. Files highlighted in cyan are part of today’s 10-question mission.
      </p>

      <ul className="mt-6 space-y-2.5">
        {PUZZLES.map((p) => {
          const isToday = dailySet.has(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => go(isToday && !mission.finished ? "/mission" : `/case/${p.id}`)}
                className={`file-card flex w-full items-center justify-between gap-3 p-4 text-left transition hover:border-cyan2/40 hover:bg-white/[0.04] ${
                  isToday ? "border-cyan2/30" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-paperdim">
                    <span>#{String(p.id).padStart(2, "0")}</span>
                    <span>·</span>
                    <span>{p.category}</span>
                    {isToday && (
                      <span className="rounded-full border border-cyan2/40 bg-cyan2/15 px-2 py-0.5 text-[9px] text-cyan2">
                        Today
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-sm text-paper">{p.asked}</p>
                  <div className="mt-2">
                    <DifficultyDots level={p.difficulty} />
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-cyan2">
                  {isToday && !mission.finished ? "Play" : "Practice"} →
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
