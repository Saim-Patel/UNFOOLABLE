import { go } from "../lib/route";
import { formatLy, rankFor } from "../lib/scoring";
import { allMissions, bestLy, currentStreak, totalLy, totalPoints } from "../lib/storage";

export function Board() {
  const missions = allMissions();
  const totalPts = totalPoints();
  const { rank } = rankFor(totalPts);

  return (
    <div className="animate-rise space-y-5">
      <div>
        <h2 className="glow-text font-display text-3xl font-black sm:text-4xl">Flight Log</h2>
        <p className="mt-2 text-sm text-paperdim">
          Your personal deep-space mission history, distance totals, and streak saved locally on this device.
        </p>
      </div>

      <section className="grid grid-cols-3 gap-3 text-center">
        <div className="file-card p-4">
          <p className="font-display text-lg font-bold text-paper sm:text-xl">{formatLy(totalLy())}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-paperdim">Total Dist</p>
        </div>
        <div className="file-card p-4">
          <p className="font-display text-lg font-bold text-amber2 sm:text-xl">{formatLy(bestLy())}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-paperdim">Best Run</p>
        </div>
        <div className="file-card p-4">
          <p className="font-display text-lg font-bold text-cyan2 sm:text-xl">{currentStreak()}d</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-paperdim">Streak</p>
        </div>
      </section>

      <section className="file-card p-5">
        <div className="flex items-center justify-between">
          <span className="file-tab">Recent Missions</span>
          <span className="font-mono text-xs text-amber2">{rank.label}</span>
        </div>

        {missions.length === 0 ? (
          <p className="mt-4 text-sm text-paperdim">
            No missions logged yet. Launch today’s 10-transmission flight to record your first distance.
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {missions.map((m) => (
              <li
                key={m.date}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-paper">
                    Mission #{String(m.missionNo).padStart(3, "0")}
                  </p>
                  <p className="font-mono text-[10px] text-paperdim">
                    {m.date} · {m.caughtCount}/10 caught
                  </p>
                </div>
                <div className="text-right font-mono">
                  <p className="text-sm font-semibold text-amber2">{formatLy(m.totalLy)}</p>
                  <p className="text-[10px] text-paperdim">{m.finished ? "complete" : "in progress"}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary" onClick={() => go("/mission")}>
          Daily Mission
        </button>
        <button className="btn-ghost" onClick={() => go("/")}>
          Command Deck
        </button>
      </div>
    </div>
  );
}
