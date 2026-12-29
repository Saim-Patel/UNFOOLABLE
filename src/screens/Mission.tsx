import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RichText } from "../components/RichText";
import { AscentChart, DifficultyDots, NextCaseCountdown, OrbitTracker, Stamp } from "../components/bits";
import { getPuzzle, getToday } from "../lib/game";
import { go } from "../lib/route";
import {
  DAILY_COUNT,
  PROOF_SECONDS,
  ROUND_SECONDS,
  effectiveCatchRate,
  formatLy,
  rankFor,
  scoreAttempt,
} from "../lib/scoring";
import { missionShareText, renderMissionCard } from "../lib/shareCard";
import { seededOrder } from "../lib/shuffle";
import { currentStreak, getOrCreateMission, saveMission, totalPoints } from "../lib/storage";
import type { Attempt, DailyMission, Puzzle } from "../types";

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

function recalcMission(m: DailyMission): DailyMission {
  const doneAttempts = m.puzzleIds.map((id) => m.attempts[id]).filter((a): a is Attempt => Boolean(a?.finished));
  const totalPts = doneAttempts.reduce((sum, a) => sum + a.points, 0);
  const caughtCount = doneAttempts.filter((a) => a.caught).length;
  const finished = doneAttempts.length >= m.puzzleIds.length;
  return {
    ...m,
    totalPoints: totalPts,
    totalLy: totalPts * 10,
    caughtCount,
    finished,
    completedAt: finished ? (m.completedAt ?? Date.now()) : null,
  };
}

export function MissionScreen() {
  const today = getToday();
  const [mission, setMission] = useState<DailyMission>(() => getOrCreateMission(today.date));
  const [showingSummary, setShowingSummary] = useState<boolean>(() => getOrCreateMission(today.date).finished);

  const persist = useCallback((next: DailyMission) => {
    const updated = recalcMission(next);
    setMission(updated);
    saveMission(updated);
    return updated;
  }, []);

  if (showingSummary && mission.finished) {
    return <MissionDebrief mission={mission} />;
  }

  const activeIdx = Math.min(mission.currentIndex, mission.puzzleIds.length - 1);
  const puzzleId = mission.puzzleIds[activeIdx];
  const puzzle = getPuzzle(puzzleId);
  if (!puzzle) return null;

  const existingAttempt = mission.attempts[puzzle.id] ?? null;

  const handleAttemptChange = (a: Attempt) => {
    persist({ ...mission, attempts: { ...mission.attempts, [puzzle.id]: a } });
  };

  const handleNext = () => {
    if (activeIdx + 1 >= mission.puzzleIds.length) {
      const done = persist({ ...mission, currentIndex: activeIdx });
      if (done.finished) setShowingSummary(true);
    } else {
      persist({ ...mission, currentIndex: activeIdx + 1 });
    }
  };

  return (
    <div className="animate-rise">
      {/* Slim Krillion-style top progress */}
      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between font-mono text-xs text-paperdim">
          <span>
            {String(activeIdx + 1).padStart(2, "0")} / {DAILY_COUNT}
          </span>
          <span className="text-paper">{formatLy(mission.totalLy)}</span>
        </div>
        <OrbitTracker
          puzzleIds={mission.puzzleIds}
          attempts={mission.attempts}
          currentIndex={activeIdx}
        />
      </div>

      <TransmissionFlow
        key={puzzle.id}
        puzzle={puzzle}
        index={activeIdx}
        totalCount={mission.puzzleIds.length}
        initialAttempt={existingAttempt}
        onAttemptChange={handleAttemptChange}
        onNext={handleNext}
      />
    </div>
  );
}

function TransmissionFlow({
  puzzle,
  index,
  totalCount,
  initialAttempt,
  onAttemptChange,
  onNext,
}: {
  puzzle: Puzzle;
  index: number;
  totalCount: number;
  initialAttempt: Attempt | null;
  onAttemptChange: (a: Attempt) => void;
  onNext: () => void;
}) {
  const [attempt, setAttempt] = useState<Attempt | null>(initialAttempt);
  const [pick, setPick] = useState<number | null>(null);
  const [openInterrogation, setOpenInterrogation] = useState<boolean>(
    initialAttempt?.asked !== null && initialAttempt?.asked !== undefined,
  );
  const [now, setNow] = useState(() => Date.now());
  const settlingRef = useRef(false);

  const update = useCallback(
    (next: Attempt) => {
      setAttempt(next);
      onAttemptChange(next);
    },
    [onAttemptChange],
  );

  const running = attempt !== null && !attempt.finished;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  const roundLeftMs = attempt ? Math.max(0, ROUND_MS - (now - attempt.startedAt)) : ROUND_MS;
  const proofLeftMs = attempt && attempt.accusedAt ? Math.max(0, PROOF_MS - (now - attempt.accusedAt)) : PROOF_MS;

  type Phase = "ready" | "play" | "proof" | "settling" | "result";
  let phase: Phase;
  if (!attempt) phase = "ready";
  else if (attempt.finished) phase = "result";
  else if (attempt.accusedAt === null) phase = roundLeftMs > 0 ? "play" : "settling";
  else if (attempt.caught && attempt.proofChoice === null && !attempt.proofSkipped && proofLeftMs > 0) phase = "proof";
  else phase = "settling";

  const finalize = useCallback(
    (a: Attempt) => {
      if (settlingRef.current) return;
      settlingRef.current = true;
      const catchRate = effectiveCatchRate(puzzle.difficulty);
      const breakdown = scoreAttempt({
        caught: a.caught === true,
        secondsLeft: a.secondsLeft,
        usedInterrogation: a.asked !== null,
        proofCorrect: a.proofCorrect,
        catchRate,
      });
      update({
        ...a,
        caught: a.caught === true,
        finished: true,
        points: breakdown.total,
        ly: breakdown.ly,
        breakdown,
      });
    },
    [puzzle.difficulty, update],
  );

  useEffect(() => {
    if (!attempt || attempt.finished || phase !== "settling") return;
    if (attempt.accusedAt === null) {
      finalize({ ...attempt, accusedAt: Date.now(), caught: false, timedOut: true, secondsLeft: 0 });
    } else {
      finalize(attempt);
    }
  }, [attempt, phase, finalize]);

  const proofOrder = useMemo(() => seededOrder(puzzle.proof.options.length, puzzle.id), [puzzle]);

  if (phase === "ready") {
    return (
      <div className="surface p-7 text-center">
        <div className="flex items-center justify-center gap-2.5 text-xs text-paperdim">
          <span>{puzzle.category}</span>
          <span>·</span>
          <DifficultyDots level={puzzle.difficulty} />
        </div>
        <h2 className="mt-3 text-2xl font-bold tracking-tight text-paper">
          Question {index + 1} of {totalCount}
        </h2>
        <p className="mx-auto mt-2 max-w-xs text-sm text-paperdim">
          Five claims from an AI. One is false. You have 30 seconds.
        </p>
        <button
          className="btn-primary mt-6 w-full"
          onClick={() => {
            setNow(Date.now());
            update(freshAttempt(puzzle.id));
          }}
        >
          Start timer
        </button>
      </div>
    );
  }

  if (!attempt) return null;

  if (phase === "result") {
    const bd = attempt.breakdown;
    const isLast = index + 1 >= totalCount;
    return (
      <div className="animate-rise space-y-4">
        <div className="surface p-6 text-center">
          <Stamp caught={attempt.caught === true} />
          <p className="mt-4 font-mono text-4xl font-medium tracking-tight text-paper">
            {attempt.caught ? `+${formatLy(attempt.ly)}` : "0 ly"}
          </p>
          {bd && (
            <p className="mt-1.5 text-xs font-medium" style={{ color: bd.tier.color }}>
              {bd.tier.label} · {bd.total} pts
            </p>
          )}
          {attempt.timedOut && <p className="mt-2 text-xs text-stamp">Time ran out.</p>}
          {bd && attempt.caught && (
            <div className="mt-5 flex justify-center gap-4 border-t border-line pt-4 font-mono text-xs text-paperdim">
              <span>Catch +{bd.base}</span>
              <span>Rarity +{bd.rarityBonus}</span>
              <span>Speed +{bd.speed}</span>
              <span>Proof +{bd.proof}</span>
            </div>
          )}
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
          <p className="mt-2.5 text-xs text-paperdim">{puzzle.lesson}</p>
          <a
            href={puzzle.source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 inline-block text-xs font-medium text-amber2 underline underline-offset-4 hover:opacity-80"
          >
            {puzzle.source.label} ↗
          </a>
        </div>

        <button className="btn-primary w-full py-3.5" onClick={onNext}>
          {isLast ? "View final results →" : `Next question (${index + 2}/${totalCount}) →`}
        </button>
      </div>
    );
  }

  const secondsShown = Math.ceil(roundLeftMs / 1000);
  const pct = (roundLeftMs / ROUND_MS) * 100;

  return (
    <div className="pb-24">
      {phase === "play" && (
        <div className="mb-5" role="timer" aria-label={`${secondsShown} seconds left`}>
          <div className="mb-1.5 flex items-center justify-between text-xs text-paperdim">
            <span className="flex items-center gap-2">
              {puzzle.category} · <DifficultyDots level={puzzle.difficulty} />
            </span>
            <span className={`font-mono text-sm font-medium tabular-nums ${roundLeftMs <= 8000 ? "text-stamp" : "text-paper"}`}>
              0:{String(secondsShown).padStart(2, "0")}
            </span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-line">
            <div
              className={`h-full transition-[width] duration-100 ease-linear ${roundLeftMs <= 8000 ? "bg-stamp" : "bg-amber2"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <h2 className="mb-5 text-xl font-bold leading-snug tracking-tight text-paper sm:text-2xl">
        {puzzle.asked}
      </h2>

      <ol className="space-y-2.5">
        {puzzle.claims.map((c, i) => {
          const selected = (phase === "play" ? pick : attempt.selected) === i;
          return (
            <li key={i}>
              <button
                type="button"
                disabled={phase !== "play"}
                aria-pressed={selected}
                onClick={() => setPick(i)}
                className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3.5 text-left text-[14px] leading-relaxed transition-colors ${
                  selected
                    ? "border-stamp bg-stamp/10 text-paper"
                    : "border-line bg-coal text-paper/90 hover:border-paperdim"
                } disabled:cursor-default`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${
                    selected ? "bg-stamp text-white" : "bg-slate2 text-paperdim"
                  }`}
                >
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

      {phase === "play" && (
        <div className="mt-5">
          {!openInterrogation ? (
            <button
              className="text-xs font-medium text-paperdim underline underline-offset-4 transition hover:text-paper"
              onClick={() => setOpenInterrogation(true)}
            >
              Ask the AI one question (−20% points)
            </button>
          ) : (
            <div className="surface space-y-2 p-4">
              <p className="mb-2 text-xs text-paperdim">Pick one follow-up question:</p>
              {puzzle.interrogation.map((item, i) => {
                const chosen = attempt.asked === i;
                const locked = attempt.asked !== null && !chosen;
                return (
                  <div key={i}>
                    <button
                      type="button"
                      disabled={attempt.asked !== null}
                      onClick={() => {
                        if (attempt.asked === null) update({ ...attempt, asked: i });
                      }}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${
                        chosen ? "border-amber2 bg-amber2/10" : "border-line bg-[#0b101b] hover:border-paperdim"
                      } ${locked ? "opacity-35" : ""}`}
                    >
                      <span className="mr-2 font-mono text-[10px] text-paperdim">
                        {item.claim === null ? "General" : `#${item.claim + 1}`}
                      </span>
                      <RichText text={item.q} />
                    </button>
                    {chosen && (
                      <p className="mt-2 rounded-lg border-l-2 border-amber2 bg-[#0b101b] p-3 text-xs leading-relaxed text-paper/90">
                        <RichText text={item.a} />
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {phase === "proof" && (
        <div className="surface mt-5 p-5" role="timer" aria-label="Proof step">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-caught">Caught! Bonus +150 ly</span>
            <span className="font-mono text-paperdim">{Math.ceil(proofLeftMs / 1000)}s</span>
          </div>
          <p className="mb-3 text-sm font-medium text-paper">Which source settles it?</p>
          <div className="mb-3 h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-caught" style={{ width: `${(proofLeftMs / PROOF_MS) * 100}%` }} />
          </div>
          <div className="space-y-2">
            {proofOrder.map((orig) => (
              <button
                key={orig}
                type="button"
                onClick={() => update({ ...attempt, proofChoice: orig, proofCorrect: orig === puzzle.proof.correct })}
                className="w-full rounded-xl border border-line bg-[#0b101b] px-3.5 py-3 text-left text-sm transition hover:border-caught"
              >
                <RichText text={puzzle.proof.options[orig]} />
              </button>
            ))}
          </div>
          <button
            className="mt-3 w-full text-xs text-paperdim underline underline-offset-4 hover:text-paper"
            onClick={() => update({ ...attempt, proofSkipped: true })}
          >
            Skip bonus
          </button>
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
                update({
                  ...attempt,
                  selected: pick,
                  accusedAt: Date.now(),
                  caught: pick === puzzle.lie,
                  secondsLeft: left,
                });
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

function MissionDebrief({ mission }: { mission: DailyMission }) {
  const [card, setCard] = useState<{ url: string; blob: Blob } | null>(null);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const { rank } = rankFor(totalPoints());
  const streak = currentStreak(mission.date);
  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined) || `${window.location.origin}${window.location.pathname}`;

  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    renderMissionCard({ mission, rankLabel: rank.label, streak, siteUrl })
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setCard({ url, blob });
      })
      .catch(() => {});
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [mission, rank.label, siteUrl, streak]);

  const text = missionShareText(mission, siteUrl);

  const saveCard = async () => {
    if (!card) return;
    const file = new File([card.blob], `unfoolable-mission-${mission.missionNo}.png`, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        return;
      }
    } catch {
      /* fallback download */
    }
    const a = document.createElement("a");
    a.href = card.url;
    a.download = `unfoolable-mission-${mission.missionNo}.png`;
    a.click();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="animate-rise space-y-6">
      <section className="surface p-6 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-paperdim">
          Mission #{String(mission.missionNo).padStart(3, "0")}
        </p>
        <p className="mt-2 font-mono text-5xl font-medium tracking-tight text-paper">
          {formatLy(mission.totalLy)}
        </p>
        <p className="mt-2 text-xs text-paperdim">
          {mission.caughtCount} of 10 caught · {mission.totalPoints}/1,000 pts
          {streak > 0 ? ` · ${streak}d streak` : ""}
        </p>

        <div className="mt-5">
          <AscentChart puzzleIds={mission.puzzleIds} attempts={mission.attempts} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button className="btn-primary" onClick={copy}>
            {copied ? "Copied!" : "Share result"}
          </button>
          <button className="btn-ghost" onClick={saveCard} disabled={!card}>
            Save card
          </button>
        </div>

        <p className="mt-4 text-xs text-paperdim">
          Next mission in <NextCaseCountdown />
        </p>
      </section>

      <section>
        <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-paperdim">
          Today’s answers
        </h3>
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-coal">
          {mission.puzzleIds.map((pid, i) => {
            const p = getPuzzle(pid);
            const a = mission.attempts[pid];
            if (!p || !a) return null;
            const open = expanded === pid;
            const color = a.breakdown?.tier.color ?? "#64748b";
            return (
              <div key={pid}>
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : pid)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate2/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[11px] text-paperdim">
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      <span style={{ color }}>{a.breakdown?.tier.label}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-paper">{p.asked}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-paper">{formatLy(a.ly)}</span>
                </button>
                {open && (
                  <div className="border-t border-line bg-[#0b101b] px-4 py-3 text-xs leading-relaxed">
                    <p className="text-paper">
                      <span className="font-semibold text-stamp">Lie: </span>
                      <RichText text={p.claims[p.lie]} />
                    </p>
                    <p className="mt-2 text-paper/90">
                      <span className="font-semibold text-caught">Truth: </span>
                      <RichText text={p.truth} />
                    </p>
                    <a
                      href={p.source.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-2 inline-block text-amber2 underline underline-offset-4"
                    >
                      {p.source.label} ↗
                    </a>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
