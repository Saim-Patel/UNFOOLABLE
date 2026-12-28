import { go } from "../lib/route";
import { RANKS } from "../lib/scoring";

export function How() {
  return (
    <div className="animate-rise">
      <h2 className="font-type text-4xl">How to play</h2>
      <section className="file-card mt-6 p-4 text-[15px] leading-relaxed">
        <span className="file-tab">The rules</span>
        <ol className="mt-1 list-decimal space-y-2 pl-5">
          <li>Every day there is one new case: an AI answered a question with five claims.</li>
          <li>Exactly one claim is false. Find it in 30 seconds. You get one accusation and no undo.</li>
          <li>You may interrogate the AI once. It answers confidently, so read the reply carefully. It costs 20% of your points.</li>
          <li>If you catch the lie, you may prove it by picking the source that settles it for a bonus.</li>
        </ol>
      </section>

      <section className="file-card mt-6 p-4 text-[15px] leading-relaxed">
        <span className="file-tab">Scoring</span>
        <ul className="mt-1 space-y-2">
          <li>
            <strong className="text-amber2">100</strong> points for catching the lie.
          </li>
          <li>
            <strong className="text-amber2">Up to +150</strong> rarity bonus. The fewer players who catch a lie, the more it is worth.
          </li>
          <li>
            <strong className="text-amber2">+1 per second</strong> left on the clock, up to 30.
          </li>
          <li>
            <strong className="text-amber2">+50</strong> for proving it with the right source.
          </li>
          <li>
            <strong className="text-amber2">−20%</strong> of the catch and rarity points if you interrogate the AI.
          </li>
        </ul>
        <p className="mt-3 text-sm text-paperdim">
          Rarity starts from the author’s difficulty rating and shifts to real player data as more people play.
        </p>
      </section>

      <section className="file-card mt-6 p-4 text-[15px]">
        <span className="file-tab">Ranks</span>
        <ul className="mt-1 space-y-1">
          {RANKS.map((r) => (
            <li key={r.label} className="flex justify-between">
              <span className="font-type text-lg">{r.label}</span>
              <span className="text-paperdim">{r.min}+ pts</span>
            </li>
          ))}
        </ul>
      </section>

      <button className="btn-primary mt-6 w-full" onClick={() => go("/")}>
        Back to the case file
      </button>
    </div>
  );
}
