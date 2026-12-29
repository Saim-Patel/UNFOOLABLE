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
import {
  currentStreak,
  getOrCreateMission,
  saveMission,
  totalPoints,
} from "../lib/storage";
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
  const [showingSummary, setShowingSummary] = useState<boolean>(() => {
    const m = getOrCreateMission(today.date);
    return m.finished;
  });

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
    persist({
      ...mission,
      attempts: { ...mission.attempts, [puzzle.id]: a },
    });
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
      {/* Sticky Telemetry Header */}
      <div className="file-card mb-5 p-4">
        <div className="mb-2.5 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.2em]">
          <span className="text-cyan2">
            Transmission {String(activeIdx + 1).padStart(2, "0")} / {DAILY_COUNT}
          </span>
          <span className="text-amber2">{formatLy(mission.totalLy)}</span>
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
  const [openInterrogation, setOpenInterrogation] = useState<boolean>(initialAttempt?.asked !== null && initialAttempt?.asked !== undefined);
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

  const start = () => {
    setNow(Date.now());
    update(freshAttempt(puzzle.id));
  };

  const accuse = () => {
    if (!attempt || pick === null) return;
    const left = Math.max(0, Math.floor((ROUND_MS - (Date.now() - attempt.startedAt)) / 1000));
    update({
      ...attempt,
      selected: pick,
      accusedAt: Date.now(),
      caught: pick === puzzle.lie,
      secondsLeft: left,
    });
  };

  const ask = (i: number) => {
    if (!attempt || attempt.asked !== null) return;
    update({ ...attempt, asked: i });
  };

  const chooseProof = (orig: number) => {
    if (!attempt) return;
    update({ ...attempt, proofChoice: orig, proofCorrect: orig === puzzle.proof.correct });
  };

  const skipProof = () => {
    if (!attempt) return;
    update({ ...attempt, proofSkipped: true });
  };

  const proofOrder = useMemo(() => seededOrder(puzzle.proof.options.length, puzzle.id), [puzzle]);

  if (phase === "ready") {
    return (
      <div className="file-card p-6 text-center">
        <span className="file-tab">{puzzle.category}</span>
        <div className="mt-4 flex justify-center">
          <DifficultyDots level={puzzle.difficulty} />
        </div>
        <h2 className="mt-3 font-display text-2xl font-bold tracking-wide text-paper sm:text-3xl">
          Incoming Transmission #{String(index + 1).padStart(2, "0")}
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-paperdim">
          An AI answered a question with five claims. One is fabricated. You have{" "}
          <span className="text-paper">30 seconds</span> to lock onto the lie and earn up to{" "}
          <span className="text-amber2">1,000 ly</span>.
        </p>
        <button className="btn-primary mt-6 w-full !py-3.5 !text-sm" onClick={start}>
          Decode Transmission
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
        <div className="file-card p-6 text-center">
          <Stamp caught={attempt.caught === true} />
          <p className="glow-text mt-4 font-display text-4xl font-black sm:text-5xl">
            {attempt.caught ? `+${formatLy(attempt.ly)}` : "0 ly"}
          </p>
          {bd && (
            <p
              className="mt-2 font-mono text-xs font-semibold uppercase tracking-[0.22em]"
              style={{ color: bd.tier.color }}
            >
              {bd.tier.emoji} {bd.tier.label} · {bd.total} pts
            </p>
          )}
          {attempt.timedOut && (
            <p className="mt-2 font-mono text-xs text-stamp">Signal timed out before accusation.</p>
          )}
          {bd && attempt.caught && (
            <div className="mx-auto mt-4 grid max-w-sm grid-cols-4 gap-2 font-mono text-[10px]">
              <StatMini label="Catch" value={`+${bd.base}`} />
              <StatMini label="Rarity" value={`+${bd.rarityBonus}`} />
              <StatMini label="Speed" value={`+${bd.speed}`} />
              <StatMini label="Proof" value={`+${bd.proof}`} />
            </div>
          )}
        </div>

        <div className="file-card p-5">
          <span className="file-tab">Verified Truth</span>
          <p className="mt-3 text-sm leading-relaxed text-paper">
            <span className="font-semibold text-stamp">Lie #{puzzle.lie + 1}: </span>
            <RichText text={puzzle.claims[puzzle.lie]} />
          </p>
          <p className="mt-3 text-sm leading-relaxed text-paper/90">
            <span className="font-semibold text-caught">Truth: </span>
            <RichText text={puzzle.truth} />
          </p>
          <p className="mt-2.5 text-xs leading-relaxed text-paperdim">
            <span className="text-amber2">Takeaway: </span>
            {puzzle.lesson}
          </p>
          <a
            href={puzzle.source.url}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-3 inline-block font-mono text-xs text-cyan2 underline underline-offset-4 hover:text-paper"
          >
            Source: {puzzle.source.label} ↗
          </a>
        </div>

        <button className="btn-primary w-full !py-3.5 !text-sm" onClick={onNext}>
          {isLast ? "Open Mission Debrief →" : `Next Transmission (${index + 2}/${totalCount}) →`}
        </button>
      </div>
    );
  }

  const secondsShown = Math.ceil(roundLeftMs / 1000);
  const pct = (roundLeftMs / ROUND_MS) * 100;
  const barColor =
    roundLeftMs <= 8000
      ? "from-rose-500 to-pink-500"
      : roundLeftMs <= 16000
        ? "from-amber-400 to-orange-500"
        : "from-cyan-400 to-violet-500";

  return (
    <div className="pb-24">
      {/* Live Timer */}
      {phase === "play" && (
        <div className="file-card mb-4 p-3.5" role="timer" aria-label={`${secondsShown} seconds left`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-paperdim">
              <span>{puzzle.category}</span>
              <span>·</span>
              <DifficultyDots level={puzzle.difficulty} />
            </div>
            <span
              className={`font-display text-2xl font-bold tabular-nums ${
                roundLeftMs <= 8000 ? "text-stamp" : "text-paper"
              }`}
            >
              {secondsShown}s
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full bg-gradient-to-r transition-[width] duration-100 ease-linear ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      {/* Prompt */}
      <section className="file-card mb-4 p-4">
        <span className="file-tab">Query Sent to AI</span>
        <p className="mt-2.5 text-[15px] font-medium leading-relaxed text-paper">{puzzle.asked}</p>
      </section>

      {/* Claims */}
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
                  aria-pressed={selected}
                  onClick={() => setPick(i)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[14px] leading-relaxed transition ${
                    selected
                      ? "border-stamp bg-stamp/15 shadow-[0_0_20px_rgba(244,63,94,0.22)]"
                      : "border-white/10 bg-black/25 hover:border-cyan2/40 hover:bg-white/[0.04]"
                  } disabled:cursor-default`}
                >
                  <span
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-[11px] font-semibold ${
                      selected
                        ? "border-stamp bg-stamp text-white"
                        : "border-white/25 text-paperdim"
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className="text-paper/95">
                    <RichText text={c} />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Interrogation */}
      {phase === "play" && (
        <section className="file-card mb-4 p-4">
          <span className="file-tab">Probe Signal (−20%)</span>
          {!openInterrogation ? (
            <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-paperdim">Ask the AI one follow-up. Costs 20% of catch & rarity points.</p>
              <button className="btn-ghost shrink-0 !py-2" onClick={() => setOpenInterrogation(true)}>
                Open Probe
              </button>
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              {puzzle.interrogation.map((item, i) => {
                const chosen = attempt.asked === i;
                const locked = attempt.asked !== null && !chosen;
                return (
                  <div key={i}>
                    <button
                      type="button"
                      disabled={attempt.asked !== null}
                      onClick={() => ask(i)}
                      className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition ${
                        chosen
                          ? "border-amber2 bg-amber2/10"
                          : "border-white/10 bg-black/25 hover:border-white/30"
                      } ${locked ? "opacity-35" : ""}`}
                    >
                      <span className="mr-2 font-mono text-[10px] uppercase tracking-wider text-cyan2">
                        {item.claim === null ? "General" : `Claim ${item.claim + 1}`}
                      </span>
                      <RichText text={item.q} />
                    </button>
                    {chosen && (
                      <div className="animate-rise mt-2 rounded-xl border-l-2 border-amber2 bg-black/40 p-3 text-xs leading-relaxed text-paper/90">
                        <p className="mb-1 font-mono text-[10px] uppercase tracking-widest text-amber2">AI Reply</p>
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

      {/* Proof step */}
      {phase === "proof" && (
        <section className="file-card mb-4 border-caught/40 p-5" role="timer" aria-label="Proof step">
          <span className="file-tab !border-caught/40 !bg-caught/15 !text-caught">Lie Locked · Bonus +150 ly</span>
          <p className="mt-3 font-display text-xl font-bold text-paper">Verify the source to boost your orbit</p>
          <div className="mt-2 mb-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-caught transition-[width] duration-100 ease-linear"
              style={{ width: `${(proofLeftMs / PROOF_MS) * 100}%` }}
            />
          </div>
          <div className="space-y-2">
            {proofOrder.map((orig) => (
              <button
                key={orig}
                type="button"
                onClick={() => chooseProof(orig)}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-3 text-left text-sm transition hover:border-caught/60 hover:bg-caught/10"
              >
                <RichText text={puzzle.proof.options[orig]} />
              </button>
            ))}
          </div>
          <button className="btn-ghost mt-3 w-full" onClick={skipProof}>
            Skip Bonus
          </button>
        </section>
      )}

      {phase === "play" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-ink/85 px-4 py-3 backdrop-blur-xl">
          <div className="mx-auto max-w-2xl">
            <button className="btn-danger w-full !py-3.5 !text-sm" disabled={pick === null} onClick={accuse}>
              {pick === null ? "Select the fabricated claim" : `Flag Claim ${pick + 1} as the Lie`}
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
  const total = totalPoints();
  const { rank } = rankFor(total);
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
      .catch(() => {
        /* ignore canvas fallback */
      });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [mission, rank.label, siteUrl, streak]);

  const text = missionShareText(mission, siteUrl);

  const share = async () => {
    if (card) {
      const file = new File([card.blob], `unfoolable-mission-${mission.missionNo}.png`, { type: "image/png" });
      try {
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], text });
          return;
        }
      } catch {
        /* fall through */
      }
      const a = document.createElement("a");
      a.href = card.url;
      a.download = `unfoolable-mission-${mission.missionNo}.png`;
      a.click();
    }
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
    <div className="animate-rise space-y-5">
      {/* Hero Debrief */}
      <section className="file-card p-6 text-center">
        <span className="file-tab">Mission #{String(mission.missionNo).padStart(3, "0")} Debrief</span>
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.25em] text-paperdim">Deep-Space Distance</p>
        <p className="glow-text mt-1 font-display text-5xl font-black sm:text-6xl">
          {formatLy(mission.totalLy)}
        </p>
        <p className="mt-2 font-mono text-xs text-paperdim">
          {mission.totalPoints} / 1,000 pts · {mission.caughtCount}/10 AI lies caught
          {streak > 0 ? ` · ${streak}-day streak` : ""}
        </p>

        <div className="mt-5">
          <AscentChart puzzleIds={mission.puzzleIds} attempts={mission.attempts} />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button className="btn-primary" onClick={share} disabled={!card}>
            Share Flight Card
          </button>
          <button className="btn-ghost" onClick={copy}>
            {copied ? "Grid Copied ✓" : "Copy Emoji Grid"}
          </button>
        </div>

        <p className="mt-4 font-mono text-xs text-paperdim">
          Next mission in <NextCaseCountdown />
        </p>
      </section>

      {/* Share card preview */}
      {card && (
        <section className="file-card p-4">
          <span className="file-tab">Flight Dossier Card</span>
          <img
            src={card.url}
            alt="Your UNFOOLABLE deep-space mission card"
            className="mt-3 w-full rounded-xl border border-white/10"
          />
        </section>
      )}

      {/* 10-Transmission Flight Log */}
      <section className="file-card p-5">
        <span className="file-tab">Transmission Log (10)</span>
        <div className="mt-3 space-y-2.5">
          {mission.puzzleIds.map((pid, i) => {
            const p = getPuzzle(pid);
            const a = mission.attempts[pid];
            if (!p || !a) return null;
            const open = expanded === pid;
            const color = a.breakdown?.tier.color ?? "#64748b";
            return (
              <div key={pid} className="overflow-hidden rounded-xl border border-white/10 bg-black/25">
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : pid)}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition hover:bg-white/[0.03]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-paperdim">
                      <span>T{String(i + 1).padStart(2, "0")}</span>
                      <span>·</span>
                      <span>{p.category}</span>
                      <span>·</span>
                      <span style={{ color }}>{a.breakdown?.tier.label}</span>
                    </div>
                    <p className="mt-1 truncate text-sm text-paper">{p.asked}</p>
                  </div>
                  <div className="shrink-0 text-right font-mono text-xs">
                    <p className="font-semibold text-paper">{formatLy(a.ly)}</p>
                    <p className="text-[10px] text-paperdim">{open ? "hide" : "review"}</p>
                  </div>
                </button>
                {open && (
                  <div className="border-t border-white/10 bg-black/35 px-3.5 py-3 text-xs leading-relaxed">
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
                      className="mt-2 inline-block font-mono text-[11px] text-cyan2 underline underline-offset-4"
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

      <div className="grid grid-cols-2 gap-3">
        <button className="btn-ghost" onClick={() => go("/archive")}>
          Archive (30)
        </button>
        <button className="btn-ghost" onClick={() => go("/")}>
          Command Deck
        </button>
      </div>
    </div>
  );
}

function StatMini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
      <p className="text-paperdim">{label}</p>
      <p className="mt-0.5 text-xs font-semibold text-paper">{value}</p>
    </div>
  );
}
