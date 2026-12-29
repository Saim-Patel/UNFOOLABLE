import { go } from "../lib/route";
import { formatLy, rankFor } from "../lib/scoring";
import { allMissions, bestLy, currentStreak, totalLy, totalPoints } from "../lib/storage";

export function Board() {
  const missions = allMissions();
  const { rank } = rankFor(totalPoints());

  return (
    <div className="animate-rise space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-paper">Flight log</h2>
        <p className="mt-1 text-sm text-paperdim">Rank: <span className="text-paper">{rank.label}</span></p>
      </div>

      <div className="grid grid-cols-3 divide-x divide-line border-y border-line py-4 text-center">
        <div>
          <p className="font-mono text-base font-medium text-paper">{formatLy(totalLy())}</p>
          <p className="mt-0.5 text-[11px] text-paperdim">Total</p>
        </div>
        <div>
          <p className="font-mono text-base font-medium text-paper">{formatLy(bestLy())}</p>
          <p className="mt-0.5 text-[11px] text-paperdim">Best</p>
        </div>
        <div>
          <p className="font-mono text-base font-medium text-paper">{currentStreak()}d</p>
          <p className="mt-0.5 text-[11px] text-paperdim">Streak</p>
        </div>
      </div>

      {missions.length === 0 ? (
        <p className="text-sm text-paperdim">No missions yet. Complete today’s 10 questions to log your first score.</p>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal">
          {missions.map((m) => (
            <div key={m.date} className="flex items-center justify-between px-4 py-3 text-sm">
              <div>
                <p className="font-medium text-paper">Mission #{String(m.missionNo).padStart(3, "0")}</p>
                <p className="font-mono text-[11px] text-paperdim">
                  {m.date} · {m.caughtCount}/10 caught
                </p>
              </div>
              <p className="font-mono text-sm text-paper">{formatLy(m.totalLy)}</p>
            </div>
          ))}
        </div>
      )}

      <button className="btn-primary w-full" onClick={() => go("/mission")}>
        Play today’s mission
      </button>
    </div>
  );
}
