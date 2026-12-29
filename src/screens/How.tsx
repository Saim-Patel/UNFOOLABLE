import { go } from "../lib/route";
import { DAILY_COUNT, RANKS, TIERS } from "../lib/scoring";

const TIER_LIST = [
  { t: TIERS.quasar, range: "900–1,000 ly" },
  { t: TIERS.horizon, range: "780–890 ly" },
  { t: TIERS.nebula, range: "640–770 ly" },
  { t: TIERS.solar, range: "500–630 ly" },
  { t: TIERS.lunar, range: "320–490 ly" },
  { t: TIERS.low, range: "100–310 ly" },
  { t: TIERS.lost, range: "0 ly" },
];

export function How() {
  return (
    <div className="animate-rise space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-paper">How to play</h2>
        <p className="mt-1 text-sm text-paperdim">
          {DAILY_COUNT} questions every day. Up to 1,000 light-years per question.
        </p>
      </div>

      <section className="surface p-5 text-sm leading-relaxed text-paper/90">
        <ol className="list-decimal space-y-2 pl-5">
          <li>Each question shows an AI answer with five claims.</li>
          <li>One claim is false. Lock it in within <strong>30 seconds</strong>.</li>
          <li>Harder lies and faster answers earn more light-years.</li>
          <li>You can ask the AI one follow-up question (−20% catch & rarity points).</li>
          <li>Catching the lie unlocks a bonus source check worth <strong>+150 ly</strong>.</li>
        </ol>
      </section>

      <section>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-paperdim">
          Orbit tiers
        </h3>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal text-sm">
          {TIER_LIST.map(({ t, range }) => (
            <div key={t.key} className="flex items-center justify-between px-4 py-2.5">
              <span className="flex items-center gap-2.5 text-paper">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                {t.label}
              </span>
              <span className="font-mono text-xs text-paperdim">{range}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-paperdim">
          Ranks
        </h3>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal text-sm">
          {RANKS.map((r) => (
            <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
              <span className="text-paper">{r.label}</span>
              <span className="font-mono text-xs text-paperdim">{r.min.toLocaleString("en-US")}+ pts</span>
            </div>
          ))}
        </div>
      </section>

      <button className="btn-primary w-full" onClick={() => go("/mission")}>
        Play today’s mission
      </button>
    </div>
  );
}
