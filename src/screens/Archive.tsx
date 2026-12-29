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
      <h2 className="text-2xl font-bold tracking-tight text-paper">Archive</h2>
      <p className="mt-1 text-sm text-paperdim">30 verified cases. Practice anytime.</p>

      <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal">
        {PUZZLES.map((p) => {
          const isToday = dailySet.has(p.id);
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => go(isToday && !mission.finished ? "/mission" : `/case/${p.id}`)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate2/60"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] text-paperdim">
                  <span className="font-mono">#{String(p.id).padStart(2, "0")}</span>
                  <span>{p.category}</span>
                  <DifficultyDots level={p.difficulty} />
                  {isToday && <span className="font-semibold text-amber2">Today</span>}
                </div>
                <p className="mt-1 truncate text-sm text-paper">{p.asked}</p>
              </div>
              <span className="shrink-0 text-xs text-paperdim">
                {isToday && !mission.finished ? "Play" : "Practice"} →
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
