import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Attempt, Puzzle } from "../types";
import { RichText } from "../components/RichText";
import { DifficultyDots, Stamp } from "../components/bits";
import { go } from "../lib/route";
import { PROOF_SECONDS, ROUND_SECONDS, effectiveCatchRate, formatLy, rankFor, scoreAttempt } from "../lib/scoring";
import { renderShareCard } from "../lib/shareCard";
import { seededOrder } from "../lib/shuffle";
import { totalPoints } from "../lib/storage";

const ROUND_MS = ROUND_SECONDS * 1000;
const PROOF_MS = PROOF_SECONDS * 1000;

function freshAttempt(puzzleId: number): Attempt {
  return {
    puzzleId,
    startedAt: Date.now(),
    asked: null,
    selected: null,
    accusedAt: null,
    caught: null,
    secondsLeft: 0,
    proofChoice: null,
    proofSkipped: false,
    proofCorrect: false,
    finished: false,
    timedOut: false,
    points: 0,
    ly: 0,
    breakdown: null,
    plays: 0,
    submitted: false,
  };
}

/** Practice runner for any of the 30 archive files. */
export function CaseScreen({ puzzle }: { puzzle: Puzzle }) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [openProbe, setOpenProbe] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const settling = useRef(false);

  const running = attempt !== null && !attempt.finished;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const roundLeftMs = attempt ? Math.max(0, ROUND_MS - (now - attempt.startedAt)) : ROUND_MS;
  const proofLeftMs = attempt && attempt.accusedAt ? Math.max(0, PROOF_MS - (now - attempt.accusedAt)) : PROOF_MS;

  type Phase = "intro" | "play" | "proof" | "settling" | "result";
  let phase: Phase;
  if (!attempt) phase = "intro";
  else if (attempt.finished) phase = "result";
  else if (attempt.accusedAt === null) phase = roundLeftMs > 0 ? "play" : "settling";
  else if (attempt.caught && attempt.proofChoice === null && !attempt.proofSkipped && proofLeftMs > 0) phase = "proof";
  else phase = "settling";

  const finish = useCallback(
    (a: Attempt) => {
      if (settling.current) return;
      settling.current = true;
      const catchRate = effectiveCatchRate(puzzle.difficulty);
      const breakdown = scoreAttempt({
        caught: a.caught === true,
        secondsLeft: a.secondsLeft,
        usedInterrogation: a.asked !== null,
        proofCorrect: a.proofCorrect,
        catchRate,
      });
      setAttempt({
        ...a,
        caught: a.caught === true,
        finished: true,
        points: breakdown.total,
        ly: breakdown.ly,
        breakdown,
      });
    },
    [puzzle.difficulty],
  );

  useEffect(() => {
    if (!attempt || attempt.finished || phase !== "settling") return;
    if (attempt.accusedAt === null) {
      finish({ ...attempt, accusedAt: Date.now(), caught: false, timedOut: true, secondsLeft: 0 });
    } else {
      finish(attempt);
    }
  }, [attempt, phase, finish]);

  const proofOrder = useMemo(() => seededOrder(puzzle.proof.options.length, puzzle.id), [puzzle]);

  if (phase === "intro") {
    return (
      <div className="animate-rise file-card p-6 text-center">
        <span className="file-tab">Archive Practice · #{String(puzzle.id).padStart(2, "0")}</span>
        <div className="mt-4 flex justify-center">
          <DifficultyDots level={puzzle.difficulty} />
        </div>
        <h2 className="mt-3 font-display text-2xl font-bold text-paper">{puzzle.category}</h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-paperdim">
          Practice run on an archived AI transmission. Five claims, one lie, 30 seconds. Practice runs do not affect your daily mission score or streak.
        </p>
        <button
          className="btn-primary mt-6 w-full"
          onClick={() => {
            settling.current = false;
            setNow(Date.now());
            setAttempt(freshAttempt(puzzle.id));
          }}
        >
          Start Practice Run
        </button>
        <button className="btn-ghost mt-3 w-full" onClick={() => go("/archive")}>
          Back to Archive
        </button>
      </div>
    );
  }

  if (!attempt) return null;

  if (phase === "result") {
    return <ArchiveResult puzzle={puzzle} attempt={attempt} />;
  }

  const secondsShown = Math.ceil(roundLeftMs / 1000);
  const pct = (roundLeftMs / ROUND_MS) * 100;

  return (
    <div className="pb-24">
      {phase === "play" && (
        <div className="file-card mb-4 p-3.5" role="timer">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-paperdim">
              Practice File #{String(puzzle.id).padStart(2, "0")} · {puzzle.category}
            </span>
            <span className={`font-display text-2xl font-bold tabular-nums ${roundLeftMs <= 8000 ? "text-stamp" : "text-paper"}`}>
              {secondsShown}s
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-100 ease-linear ${
                roundLeftMs <= 8000 ? "from-rose-500 to-pink-500" : "from-cyan-400 to-violet-500"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <section className="file-card mb-4 p-4">
        <span className="file-tab">Query Sent to AI</span>
        <p className="mt-2.5 text-[15px] leading-relaxed text-paper">{puzzle.asked}</p>
      </section>

      <section className="file-card mb-4 p-4">
        <span className="file-tab">5 Claims — Find the Lie</span>
        <ol className="mt-3 space-y-2.5">
          {puzzle.claims.map((c, i) => {
            const selected = (phase === "play" ? pick : attempt.selected) === i;
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={phase !== "play"}
                  onClick={() => setPick(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm leading-relaxed transition ${
                    selected
                      ? "border-stamp bg-stamp/15"
                      : "border-white/10 bg-black/25 hover:border-cyan2/40"
                  }`}
                >
                  <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] ${selected ? "border-stamp bg-stamp text-white" : "border-white/25 text-paperdim"}`}>
                    {i + 1}
                  </span>
                  <span>
                    <RichText text={c} />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {phase === "play" && (
        <section className="file-card mb-4 p-4">
          <span className="file-tab">Probe Signal (−20%)</span>
          {!openProbe ? (
            <button className="btn-ghost mt-3 w-full" onClick={() => setOpenProbe(true)}>
              Open Probe
            </button>
          ) : (
            <div className="mt-3 space-y-2">
              {puzzle.interrogation.map((item, i) => {
                const chosen = attempt.asked === i;
                return (
                  <div key={i}>
                    <button
                      type="button"
                      disabled={attempt.asked !== null}
                      onClick={() => setAttempt({ ...attempt, asked: i })}
                      className={`w-full rounded-xl border px-3 py-2 text-left text-xs ${chosen ? "border-amber2 bg-amber2/10" : "border-white/10 bg-black/25"} ${attempt.asked !== null && !chosen ? "opacity-35" : ""}`}
                    >
                      <RichText text={item.q} />
                    </button>
                    {chosen && (
                      <div className="mt-2 rounded-xl border-l-2 border-amber2 bg-black/40 p-3 text-xs">
                        <RichText text={item.a} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {phase === "proof" && (
        <section className="file-card mb-4 border-caught/40 p-5">
          <span className="file-tab !border-caught/40 !bg-caught/15 !text-caught">Verify Source</span>
          <div className="mt-3 mb-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-caught" style={{ width: `${(proofLeftMs / PROOF_MS) * 100}%` }} />
          </div>
          <div className="space-y-2">
            {proofOrder.map((orig) => (
              <button
                key={orig}
                type="button"
                onClick={() => setAttempt({ ...attempt, proofChoice: orig, proofCorrect: orig === puzzle.proof.correct })}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-3 text-left text-sm hover:border-caught/60"
              >
                <RichText text={puzzle.proof.options[orig]} />
              </button>
            ))}
          </div>
          <button className="btn-ghost mt-3 w-full" onClick={() => setAttempt({ ...attempt, proofSkipped: true })}>
            Skip
          </button>
        </section>
      )}

      {phase === "play" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-ink/85 px-4 py-3 backdrop-blur-xl">
          <div className="mx-auto max-w-2xl">
            <button
              className="btn-danger w-full"
              disabled={pick === null}
              onClick={() => {
                if (pick === null) return;
                const left = Math.max(0, Math.floor((ROUND_MS - (Date.now() - attempt.startedAt)) / 1000));
                setAttempt({
                  ...attempt,
                  selected: pick,
                  accusedAt: Date.now(),
                  caught: pick === puzzle.lie,
                  secondsLeft: left,
                });
              }}
            >
              {pick === null ? "Select the fabricated claim" : `Flag Claim ${pick + 1} as the Lie`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function ArchiveResult({ puzzle, attempt }: { puzzle: Puzzle; attempt: Attempt }) {
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const { rank } = rankFor(totalPoints());
  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined) || `${window.location.origin}${window.location.pathname}`;

  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    if (!attempt.breakdown) return;
    renderShareCard({
      caseNo: puzzle.id,
      caught: attempt.caught === true,
      timedOut: attempt.timedOut,
      points: attempt.points,
      tierLabel: attempt.breakdown.tier.label,
      rankLabel: rank.label,
      category: puzzle.category,
      difficulty: puzzle.difficulty,
      rarityLine: null,
      siteUrl,
    })
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setCardUrl(url);
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attempt, puzzle, rank.label, siteUrl]);

  return (
    <div className="animate-rise space-y-4">
      <div className="file-card p-6 text-center">
        <Stamp caught={attempt.caught === true} />
        <p className="glow-text mt-4 font-display text-4xl font-black">
          {attempt.caught ? formatLy(attempt.ly) : "0 ly"}
        </p>
        <p className="mt-1 font-mono text-xs text-paperdim">Practice Run (not added to daily rank)</p>
      </div>

      <div className="file-card p-5 text-sm leading-relaxed">
        <span className="file-tab">Verified Truth</span>
        <p className="mt-3 text-paper">
          <span className="font-semibold text-stamp">Lie #{puzzle.lie + 1}: </span>
          <RichText text={puzzle.claims[puzzle.lie]} />
        </p>
        <p className="mt-2.5 text-paper/90">
          <span className="font-semibold text-caught">Truth: </span>
          <RichText text={puzzle.truth} />
        </p>
        <p className="mt-2 text-xs text-paperdim">
          <span className="text-amber2">Takeaway: </span>
          {puzzle.lesson}
        </p>
        <a
          href={puzzle.source.url}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-3 inline-block font-mono text-xs text-cyan2 underline underline-offset-4"
        >
          Source: {puzzle.source.label} ↗
        </a>
      </div>

      {cardUrl && (
        <div className="file-card p-4">
          <img src={cardUrl} alt="Practice card" className="w-full rounded-xl border border-white/10" />
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary" onClick={() => go("/mission")}>
          Daily Mission
        </button>
        <button className="btn-ghost" onClick={() => go("/archive")}>
          Archive
        </button>
      </div>
    </div>
  );
}
