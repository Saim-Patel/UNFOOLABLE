import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Attempt, Puzzle } from "../types";
import { RichText } from "../components/RichText";
import { DifficultyDots, Stamp } from "../components/bits";
import { go } from "../lib/route";
import { PROOF_SECONDS, ROUND_SECONDS, effectiveCatchRate, formatLy, scoreAttempt } from "../lib/scoring";
import { seededOrder } from "../lib/shuffle";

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
      setAttempt({ ...a, caught: a.caught === true, finished: true, points: breakdown.total, ly: breakdown.ly, breakdown });
    },
    [puzzle.difficulty],
  );

  useEffect(() => {
    if (!attempt || attempt.finished || phase !== "settling") return;
    if (attempt.accusedAt === null) finish({ ...attempt, accusedAt: Date.now(), caught: false, timedOut: true, secondsLeft: 0 });
    else finish(attempt);
  }, [attempt, phase, finish]);

  const proofOrder = useMemo(() => seededOrder(puzzle.proof.options.length, puzzle.id), [puzzle]);

  if (phase === "intro") {
    return (
      <div className="surface p-7 text-center">
        <div className="flex items-center justify-center gap-2 text-xs text-paperdim">
          <span>Practice · #{String(puzzle.id).padStart(2, "0")}</span>
          <span>·</span>
          <DifficultyDots level={puzzle.difficulty} />
        </div>
        <h2 className="mt-3 text-2xl font-bold text-paper">{puzzle.category}</h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-paperdim">
          Practice run only — does not affect your daily score or streak.
        </p>
        <button
          className="btn-primary mt-6 w-full"
          onClick={() => {
            settling.current = false;
            setNow(Date.now());
            setAttempt(freshAttempt(puzzle.id));
          }}
        >
          Start practice
        </button>
      </div>
    );
  }

  if (!attempt) return null;

  if (phase === "result") {
    return (
      <div className="animate-rise space-y-4">
        <div className="surface p-6 text-center">
          <Stamp caught={attempt.caught === true} />
          <p className="mt-4 font-mono text-4xl font-medium text-paper">
            {attempt.caught ? formatLy(attempt.ly) : "0 ly"}
          </p>
          <p className="mt-1 text-xs text-paperdim">Practice run</p>
        </div>
        <div className="surface p-5 text-sm leading-relaxed">
          <p className="text-paper">
            <span className="font-semibold text-stamp">Lie #{puzzle.lie + 1}: </span>
            <RichText text={puzzle.claims[puzzle.lie]} />
          </p>
          <p className="mt-3 text-paper/90">
            <span className="font-semibold text-caught">Truth: </span>
            <RichText text={puzzle.truth} />
          </p>
          <a
            href={puzzle.source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 inline-block text-xs text-amber2 underline underline-offset-4"
          >
            {puzzle.source.label} ↗
          </a>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button className="btn-primary" onClick={() => go("/mission")}>Daily mission</button>
          <button className="btn-ghost" onClick={() => go("/archive")}>Archive</button>
        </div>
      </div>
    );
  }

  const secondsShown = Math.ceil(roundLeftMs / 1000);

  return (
    <div className="pb-24">
      {phase === "play" && (
        <div className="mb-5">
          <div className="mb-1.5 flex items-center justify-between text-xs text-paperdim">
            <span>Practice #{puzzle.id} · {puzzle.category}</span>
            <span className={`font-mono text-sm ${roundLeftMs <= 8000 ? "text-stamp" : "text-paper"}`}>
              0:{String(secondsShown).padStart(2, "0")}
            </span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-line">
            <div
              className={`h-full ${roundLeftMs <= 8000 ? "bg-stamp" : "bg-amber2"}`}
              style={{ width: `${(roundLeftMs / ROUND_MS) * 100}%` }}
            />
          </div>
        </div>
      )}

      <h2 className="mb-5 text-xl font-bold leading-snug text-paper">{puzzle.asked}</h2>

      <ol className="space-y-2.5">
        {puzzle.claims.map((c, i) => {
          const selected = (phase === "play" ? pick : attempt.selected) === i;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={phase !== "play"}
                onClick={() => setPick(i)}
                className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left text-[14px] leading-relaxed transition-colors ${
                  selected ? "border-stamp bg-stamp/10" : "border-line bg-coal hover:border-paperdim"
                }`}
              >
                <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${selected ? "bg-stamp text-white" : "bg-slate2 text-paperdim"}`}>
                  {i + 1}
                </span>
                <span><RichText text={c} /></span>
              </button>
            </li>
          );
        })}
      </ol>

      {phase === "play" && (
        <div className="mt-5">
          {!openProbe ? (
            <button className="text-xs text-paperdim underline underline-offset-4 hover:text-paper" onClick={() => setOpenProbe(true)}>
              Ask the AI one question (−20% points)
            </button>
          ) : (
            <div className="surface space-y-2 p-4">
              {puzzle.interrogation.map((item, i) => {
                const chosen = attempt.asked === i;
                return (
                  <div key={i}>
                    <button
                      type="button"
                      disabled={attempt.asked !== null}
                      onClick={() => setAttempt({ ...attempt, asked: i })}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs ${chosen ? "border-amber2 bg-amber2/10" : "border-line bg-[#0b101b]"} ${attempt.asked !== null && !chosen ? "opacity-35" : ""}`}
                    >
                      <RichText text={item.q} />
                    </button>
                    {chosen && <p className="mt-2 rounded-lg border-l-2 border-amber2 bg-[#0b101b] p-3 text-xs"><RichText text={item.a} /></p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {phase === "proof" && (
        <div className="surface mt-5 p-5">
          <p className="mb-3 text-sm font-medium text-caught">Caught! Pick the source for +150 ly:</p>
          <div className="mb-3 h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-caught" style={{ width: `${(proofLeftMs / PROOF_MS) * 100}%` }} />
          </div>
          <div className="space-y-2">
            {proofOrder.map((orig) => (
              <button
                key={orig}
                type="button"
                onClick={() => setAttempt({ ...attempt, proofChoice: orig, proofCorrect: orig === puzzle.proof.correct })}
                className="w-full rounded-xl border border-line bg-[#0b101b] px-3.5 py-3 text-left text-sm hover:border-caught"
              >
                <RichText text={puzzle.proof.options[orig]} />
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === "play" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/95 px-5 py-3.5">
          <div className="mx-auto max-w-[560px]">
            <button
              className="btn-primary w-full"
              disabled={pick === null}
              onClick={() => {
                if (pick === null) return;
                const left = Math.max(0, Math.floor((ROUND_MS - (Date.now() - attempt.startedAt)) / 1000));
                setAttempt({ ...attempt, selected: pick, accusedAt: Date.now(), caught: pick === puzzle.lie, secondsLeft: left });
              }}
            >
              {pick === null ? "Pick the lie" : `Lock in claim ${pick + 1}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
