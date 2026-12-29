import { go } from "../lib/route";
import { DAILY_COUNT, MAX_DAILY_LY, RANKS, TIERS } from "../lib/scoring";

const TIER_LIST = [
  TIERS.quasar,
  TIERS.horizon,
  TIERS.nebula,
  TIERS.solar,
  TIERS.lunar,
  TIERS.low,
  TIERS.lost,
];

export function How() {
  return (
    <div className="animate-rise space-y-5">
      <div>
        <h2 className="glow-text font-display text-3xl font-black sm:text-4xl">Flight Manual</h2>
        <p className="mt-2 text-sm text-paperdim">
          Each day brings a fresh {DAILY_COUNT}-transmission mission. Spot AI lies fast and verify sources to fly up to{" "}
          <span className="text-amber2">{MAX_DAILY_LY.toLocaleString("en-US")} light-years</span>.
        </p>
      </div>

      <section className="file-card p-5 text-sm leading-relaxed">
        <span className="file-tab">Mission Rules</span>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-paper/90">
          <li>Every daily mission has <strong>10 AI transmissions</strong> rotated fresh at midnight IST.</li>
          <li>Each transmission contains <strong>5 claims</strong> — exactly <strong>1 is a lie</strong>.</li>
          <li>You get <strong>30 seconds</strong> and one accusation per transmission.</li>
          <li>You may open the <strong>Probe Signal</strong> once to interrogate the AI (−20% of catch & rarity points).</li>
          <li>Lock onto the lie to unlock a <strong>+150 ly source verification bonus</strong>.</li>
        </ol>
      </section>

      <section className="file-card p-5">
        <span className="file-tab">Orbit Tiers (Per Transmission)</span>
        <ul className="mt-3 space-y-2 text-sm">
          {TIER_LIST.map((t) => (
            <li key={t.key} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2">
              <span className="flex items-center gap-2 font-medium text-paper">
                <span>{t.emoji}</span>
                <span>{t.label}</span>
              </span>
              <span className="font-mono text-xs" style={{ color: t.color }}>
                {t.key === "lost"
                  ? "0 ly"
                  : t.key === "quasar"
                    ? "900–1,000 ly"
                    : t.key === "horizon"
                      ? "780–890 ly"
                      : t.key === "nebula"
                        ? "640–770 ly"
                        : t.key === "solar"
                          ? "500–630 ly"
                          : t.key === "lunar"
                            ? "320–490 ly"
                            : "100–310 ly"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="file-card p-5">
        <span className="file-tab">Space Ranks</span>
        <ul className="mt-3 space-y-1.5 text-sm">
          {RANKS.map((r) => (
            <li key={r.label} className="flex justify-between font-mono text-xs">
              <span className="font-display text-sm font-bold text-paper">{r.label}</span>
              <span className="text-paperdim">{r.min.toLocaleString("en-US")}+ pts</span>
            </li>
          ))}
        </ul>
      </section>

      <button className="btn-primary w-full" onClick={() => go("/mission")}>
        Launch Today’s Mission
      </button>
    </div>
  );
}
