import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Attempt, Puzzle } from "../types";
import { RichText } from "../components/RichText";
import { DifficultyDots, NextCaseCountdown, Stamp } from "../components/bits";
import { backendEnabled, fetchCaseBoard, fetchStats, submitResult } from "../lib/api";
import { istDateString } from "../lib/dates";
import { getToday } from "../lib/game";
import { go } from "../lib/route";
import { PROOF_SECONDS, ROUND_SECONDS, MIN_PLAYS_FOR_PUBLIC_STAT, effectiveCatchRate, rankFor, scoreAttempt } from "../lib/scoring";
import { renderShareCard } from "../lib/shareCard";
import { seededOrder } from "../lib/shuffle";
import { getDeviceId, getNickname, loadAttempt, saveAttempt, totalPoints } from "../lib/storage";

const ROUND_MS = ROUND_SECONDS * 1000;
const PROOF_MS = PROOF_SECONDS * 1000;

type Mode = "daily" | "practice";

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
    breakdown: null,
    plays: 0,
    submitted: false,
  };
}

export function CaseScreen({ puzzle }: { puzzle: Puzzle }) {
  const today = getToday();
  const isTodays = today.status === "live" && today.n === puzzle.id;
  const existing = loadAttempt(puzzle.id);
  // A past case that was never played as the daily is practice only (no points, no leaderboard).
  const mode: Mode = isTodays || existing ? "daily" : "practice";
  return <CaseFlow key={`${puzzle.id}-${mode}`} puzzle={puzzle} mode={mode} />;
}

function CaseFlow({ puzzle, mode }: { puzzle: Puzzle; mode: Mode }) {
  const [attempt, setAttemptState] = useState<Attempt | null>(() => (mode === "daily" ? loadAttempt(puzzle.id) : null));
  const [pick, setPick] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const finishing = useRef(false);

  const update = useCallback(
    (next: Attempt) => {
      setAttemptState(next);
      if (mode === "daily") saveAttempt(next);
    },
    [mode],
  );

  const running = attempt !== null && !attempt.finished;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running]);

  // ---- derive the phase from stored timestamps, so a page refresh cannot reset the clock ----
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
    async (a: Attempt) => {
      if (finishing.current) return;
      finishing.current = true;
      const stats = mode === "daily" ? await fetchStats(puzzle.id) : null;
      const catchRate = effectiveCatchRate(puzzle.difficulty, stats?.plays ?? 0, stats?.caught ?? 0);
      const breakdown = scoreAttempt({
        caught: a.caught === true,
        secondsLeft: a.secondsLeft,
        usedInterrogation: a.asked !== null,
        proofCorrect: a.proofCorrect,
        catchRate,
      });
      const done: Attempt = {
        ...a,
        caught: a.caught === true,
        finished: true,
        points: mode === "daily" ? breakdown.total : 0,
        breakdown,
        plays: stats?.plays ?? 0,
      };
      update(done);
      if (mode === "daily") {
        const ok = await submitResult({
          puzzle_id: puzzle.id,
          device_id: getDeviceId(),
          nickname: getNickname(),
          caught: done.caught === true,
          used_interrogation: done.asked !== null,
          seconds_left: done.secondsLeft,
          proof_correct: done.proofCorrect,
          points: done.points,
          played_on: istDateString(),
        });
        if (ok) update({ ...done, submitted: true });
      }
    },
    [mode, puzzle.difficulty, puzzle.id, update],
  );

  // Settle the case when time runs out, a wrong accusation is made, or the proof step ends.
  useEffect(() => {
    if (!attempt || attempt.finished || phase !== "settling") return;
    if (attempt.accusedAt === null) {
      void finish({ ...attempt, accusedAt: Date.now(), caught: false, timedOut: true, secondsLeft: 0 });
    } else {
      void finish(attempt);
    }
  }, [attempt, phase, finish]);

  const begin = () => {
    const a = freshAttempt(puzzle.id);
    setNow(Date.now());
    update(a);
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

  const chooseProof = (original: number) => {
    if (!attempt) return;
    update({ ...attempt, proofChoice: original, proofCorrect: original === puzzle.proof.correct });
  };

  const skipProof = () => {
    if (!attempt) return;
    update({ ...attempt, proofSkipped: true });
  };

  const header = (
    <div className="mb-5 flex items-center justify-between text-xs uppercase tracking-[0.2em] text-paperdim">
      <span>
        Case file #{String(puzzle.id).padStart(2, "0")} · {puzzle.category}
      </span>
      <DifficultyDots level={puzzle.difficulty} />
    </div>
  );

  if (phase === "intro") {
    return (
      <div className="animate-rise">
        {header}
        <div className="file-card p-6 text-center">
          <span className="file-tab">Classified</span>
          <p className="mt-2 font-type text-3xl">Open the case?</p>
          <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left text-sm text-paper/85">
            <li>▸ You will read one AI answer with five claims.</li>
            <li>▸ Exactly one claim is a lie.</li>
            <li>▸ You get {ROUND_SECONDS} seconds and one accusation. No undo.</li>
            <li>▸ You may interrogate the AI once, but it costs 20% of your points.</li>
          </ul>
          {mode === "practice" && (
            <p className="mt-4 rounded border border-amber2/40 bg-amber2/10 p-2 text-xs text-amber2">
              Practice run: this case is from the archive, so it earns no points and is not ranked.
            </p>
          )}
          <button className="btn-primary mt-6 w-full" onClick={begin}>
            Start the clock
          </button>
          <button className="btn-ghost mt-3 w-full" onClick={() => go("/")}>
            Not yet
          </button>
        </div>
      </div>
    );
  }

  if (!attempt) return null;

  if (phase === "result") {
    return (
      <div className="animate-rise">
        {header}
        <ResultView puzzle={puzzle} attempt={attempt} mode={mode} />
      </div>
    );
  }

  const secondsShown = Math.ceil(roundLeftMs / 1000);
  const pct = (roundLeftMs / ROUND_MS) * 100;
  const urgent = roundLeftMs <= 10_000;

  return (
    <div className="pb-28">
      {header}

      {phase === "play" && (
        <div
          className="sticky top-0 z-10 -mx-4 mb-4 border-b border-paper/10 bg-ink/95 px-4 py-3 backdrop-blur"
          role="timer"
          aria-label={`${secondsShown} seconds left`}
        >
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] uppercase tracking-[0.25em] text-paperdim">Time left</span>
            <span className={`font-type text-3xl tabular-nums ${urgent ? "text-stamp" : "text-paper"}`}>{secondsShown}s</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded bg-paper/10">
            <div
              className={`h-full transition-[width] duration-100 ease-linear ${urgent ? "bg-stamp" : "bg-amber2"}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <section className="file-card mb-5 p-4">
        <span className="file-tab">The question</span>
        <p className="mt-1 text-[15px] leading-relaxed">{puzzle.asked}</p>
      </section>

      <section className="file-card mb-5 p-4">
        <span className="file-tab">The AI answered</span>
        <ol className="mt-2 space-y-2">
          {puzzle.claims.map((c, i) => {
            const selected = (phase === "play" ? pick : attempt.selected) === i;
            return (
              <li key={i}>
                <button
                  type="button"
                  disabled={phase !== "play"}
                  aria-pressed={selected}
                  onClick={() => setPick(i)}
                  className={`flex w-full gap-3 rounded border px-3 py-3 text-left text-[15px] leading-relaxed transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber2 ${
                    selected ? "border-stamp bg-stamp/15" : "border-paper/15 bg-black/30 hover:border-paper/40"
                  } disabled:cursor-default`}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-paper/40 text-xs">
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
        <Interrogation puzzle={puzzle} asked={attempt.asked} onAsk={ask} />
      )}

      {phase === "proof" && (
        <ProofStep
          puzzle={puzzle}
          leftMs={proofLeftMs}
          onChoose={chooseProof}
          onSkip={skipProof}
        />
      )}

      {phase === "settling" && <p className="text-center text-sm text-paperdim">Filing the verdict…</p>}

      {phase === "play" && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-paper/15 bg-ink/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto max-w-xl">
            <button className="btn-primary w-full" disabled={pick === null} onClick={accuse}>
              {pick === null ? "Pick the lie" : `Accuse claim ${pick + 1}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Interrogation({
  puzzle,
  asked,
  onAsk,
}: {
  puzzle: Puzzle;
  asked: number | null;
  onAsk: (i: number) => void;
}) {
  const [open, setOpen] = useState(asked !== null);
  return (
    <section className="file-card mb-5 p-4">
      <span className="file-tab">Interrogation</span>
      {!open ? (
        <div className="mt-1">
          <p className="mb-3 text-sm text-paper/80">Put one question to the AI. It will answer confidently. This costs 20% of your points.</p>
          <button className="btn-ghost w-full" onClick={() => setOpen(true)}>
            Interrogate the AI
          </button>
        </div>
      ) : (
        <div className="mt-1 space-y-2">
          {puzzle.interrogation.map((item, i) => {
            const chosen = asked === i;
            const locked = asked !== null && !chosen;
            return (
              <div key={i}>
                <button
                  type="button"
                  disabled={asked !== null}
                  onClick={() => onAsk(i)}
                  className={`w-full rounded border px-3 py-2 text-left text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-amber2 ${
                    chosen ? "border-amber2 bg-amber2/10" : "border-paper/15 bg-black/30 hover:border-paper/40"
                  } ${locked ? "opacity-35" : ""}`}
                >
                  <span className="mr-2 text-[10px] uppercase tracking-widest text-paperdim">
                    {item.claim === null ? "general" : `claim ${item.claim + 1}`}
                  </span>
                  <RichText text={item.q} />
                </button>
                {chosen && (
                  <div className="animate-rise mt-2 rounded border-l-4 border-amber2 bg-black/40 p-3 text-sm leading-relaxed">
                    <p className="mb-1 text-[10px] uppercase tracking-widest text-amber2">The AI replies</p>
                    <RichText text={item.a} />
                  </div>
                )}
              </div>
            );
          })}
          {asked === null && <p className="text-xs text-paperdim">You can ask only one. Choose carefully.</p>}
        </div>
      )}
    </section>
  );
}

function ProofStep({
  puzzle,
  leftMs,
  onChoose,
  onSkip,
}: {
  puzzle: Puzzle;
  leftMs: number;
  onChoose: (original: number) => void;
  onSkip: () => void;
}) {
  const order = useMemo(() => seededOrder(puzzle.proof.options.length, puzzle.id), [puzzle]);
  const pct = (leftMs / PROOF_MS) * 100;
  return (
    <section className="file-card mb-5 border-caught/50 p-4" role="timer" aria-label="Proof step">
      <span className="file-tab !bg-caught">Lie caught</span>
      <p className="mt-1 font-type text-2xl">Now prove it. +50 points.</p>
      <p className="mb-3 text-sm text-paper/80">Which source settles it?</p>
      <div className="mb-3 h-1.5 overflow-hidden rounded bg-paper/10">
        <div className="h-full bg-caught transition-[width] duration-100 ease-linear" style={{ width: `${pct}%` }} />
      </div>
      <div className="space-y-2">
        {order.map((orig) => (
          <button
            key={orig}
            type="button"
            onClick={() => onChoose(orig)}
            className="w-full rounded border border-paper/15 bg-black/30 px-3 py-3 text-left text-sm transition hover:border-paper/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber2"
          >
            <RichText text={puzzle.proof.options[orig]} />
          </button>
        ))}
      </div>
      <button className="btn-ghost mt-3 w-full" onClick={onSkip}>
        Skip, no bonus
      </button>
    </section>
  );
}

function ResultView({ puzzle, attempt, mode }: { puzzle: Puzzle; attempt: Attempt; mode: Mode }) {
  const caught = attempt.caught === true;
  const bd = attempt.breakdown;
  const [stats, setStats] = useState<{ plays: number; caught: number } | null>(null);
  const [board, setBoard] = useState<{ nickname: string; points: number }[] | null>(null);
  const [card, setCard] = useState<{ url: string; blob: Blob } | null>(null);
  const [cardError, setCardError] = useState(false);
  const [copied, setCopied] = useState(false);
  const retried = useRef(false);
  const total = totalPoints();
  const { rank, next, progress } = rankFor(total);

  // If the result could not be sent earlier (offline, backend down), try again once when this screen opens.
  useEffect(() => {
    if (mode !== "daily" || attempt.submitted || !backendEnabled || retried.current) return;
    retried.current = true;
    void submitResult({
      puzzle_id: puzzle.id,
      device_id: getDeviceId(),
      nickname: getNickname(),
      caught,
      used_interrogation: attempt.asked !== null,
      seconds_left: attempt.secondsLeft,
      proof_correct: attempt.proofCorrect,
      points: attempt.points,
      played_on: istDateString(),
    }).then((ok) => {
      if (ok) saveAttempt({ ...attempt, submitted: true });
    });
  }, [attempt, caught, mode, puzzle.id]);

  // Catch rate and top scores. Loaded again after the result is stored so they include this play.
  useEffect(() => {
    if (mode !== "daily") return;
    let alive = true;
    Promise.all([fetchStats(puzzle.id), fetchCaseBoard(puzzle.id)]).then(([s, b]) => {
      if (alive) {
        setStats(s);
        setBoard(b);
      }
    });
    return () => {
      alive = false;
    };
  }, [mode, puzzle.id, attempt.submitted]);

  const rarityLine = useMemo(() => {
    if (stats && stats.plays >= MIN_PLAYS_FOR_PUBLIC_STAT) {
      const pctCaught = Math.round((100 * stats.caught) / stats.plays);
      return `${pctCaught}% of ${stats.plays} players caught this lie.`;
    }
    return null;
  }, [stats]);

  const siteUrl = (import.meta.env.VITE_SITE_URL as string | undefined) || `${window.location.origin}${window.location.pathname}`;

  useEffect(() => {
    if (mode !== "daily" || !bd) return;
    let alive = true;
    let url: string | null = null;
    renderShareCard({
      caseNo: puzzle.id,
      caught,
      timedOut: attempt.timedOut,
      points: attempt.points,
      tierLabel: bd.tier.label,
      rankLabel: rank.label,
      category: puzzle.category,
      difficulty: puzzle.difficulty,
      rarityLine,
      siteUrl,
    })
      .then((blob) => {
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setCard({ url, blob });
      })
      .catch(() => alive && setCardError(true));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [attempt.points, attempt.timedOut, bd, caught, mode, puzzle, rank.label, rarityLine, siteUrl]);

  const shareText = `${caught ? "I caught the AI’s lie" : "The AI fooled me"} in case #${puzzle.id} on UNFOOLABLE${
    caught ? ` (+${attempt.points} pts)` : ""
  }. Can you do better? ${siteUrl}`;

  const share = async () => {
    if (!card) return;
    const file = new File([card.blob], `unfoolable-case-${puzzle.id}.png`, { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText });
        return;
      }
    } catch {
      /* user cancelled or share failed, fall through to download */
    }
    download();
  };

  const download = () => {
    if (!card) return;
    const a = document.createElement("a");
    a.href = card.url;
    a.download = `unfoolable-case-${puzzle.id}.png`;
    a.click();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div>
      <div className="mb-6 text-center" aria-live="polite">
        <Stamp caught={caught} />
        {attempt.timedOut && <p className="mt-3 text-sm text-stamp">Time ran out before you accused anyone.</p>}
        {mode === "daily" ? (
          <p className="mt-4 font-type text-5xl">{caught ? `+${attempt.points}` : "0"}</p>
        ) : (
          <p className="mt-4 text-sm text-amber2">Practice run, no points awarded.</p>
        )}
        {bd && caught && (
          <p className="mt-1 text-sm uppercase tracking-[0.25em] text-amber2">{bd.tier.label}</p>
        )}
      </div>

      {mode === "daily" && bd && caught && (
        <section className="file-card mb-5 p-4 text-sm">
          <span className="file-tab">Score sheet</span>
          <dl className="mt-1 space-y-1">
            <Row label="Caught the lie" value={`+${bd.base}`} />
            <Row label="Rarity bonus" value={`+${bd.rarityBonus}`} />
            {bd.interrogationPenalty !== 0 && <Row label="Interrogation cost (−20%)" value={`${bd.interrogationPenalty}`} />}
            <Row label={`Speed (${attempt.secondsLeft}s left)`} value={`+${bd.speed}`} />
            <Row label="Proof" value={bd.proof ? `+${bd.proof}` : attempt.proofSkipped ? "skipped" : "missed"} />
            <div className="mt-2 flex justify-between border-t border-paper/20 pt-2 font-semibold">
              <dt>Total</dt>
              <dd>{attempt.points}</dd>
            </div>
          </dl>
        </section>
      )}

      <section className="file-card mb-5 p-4">
        <span className="file-tab">The lie</span>
        <ol className="mt-2 space-y-2">
          {puzzle.claims.map((c, i) => {
            const isLie = i === puzzle.lie;
            const wasPicked = attempt.selected === i;
            return (
              <li
                key={i}
                className={`flex gap-3 rounded border px-3 py-2 text-sm leading-relaxed ${
                  isLie ? "border-stamp bg-stamp/15" : "border-paper/10 bg-black/30 opacity-70"
                }`}
              >
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-paper/40 text-xs">{i + 1}</span>
                <span>
                  <RichText text={c} />
                  {isLie && <span className="ml-2 text-[10px] font-semibold uppercase tracking-widest text-stamp">the lie</span>}
                  {wasPicked && !isLie && <span className="ml-2 text-[10px] uppercase tracking-widest text-paperdim">your pick</span>}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-4 text-sm leading-relaxed">
          <span className="font-semibold text-amber2">The truth: </span>
          <RichText text={puzzle.truth} />
        </p>
        <p className="mt-3 text-sm leading-relaxed text-paper/85">
          <span className="font-semibold text-amber2">Next time: </span>
          {puzzle.lesson}
        </p>
        <a
          className="mt-3 inline-block text-sm text-amber2 underline underline-offset-4"
          href={puzzle.source.url}
          target="_blank"
          rel="noreferrer noopener"
        >
          Source: {puzzle.source.label} ↗
        </a>
      </section>

      {mode === "daily" && (
        <>
          <section className="file-card mb-5 p-4 text-sm">
            <span className="file-tab">Rarity</span>
            <p className="mt-1">
              {rarityLine ??
                (backendEnabled
                  ? "Not enough players yet to show the catch rate. You are helping set it."
                  : `Rarity bonus is based on this case’s difficulty rating (${puzzle.difficulty}/5).`)}
            </p>
          </section>

          <section className="file-card mb-5 p-4 text-sm">
            <span className="file-tab">Your rank</span>
            <div className="mt-1 flex items-baseline justify-between">
              <p className="font-type text-2xl">{rank.label}</p>
              <p className="text-paperdim">{total} pts</p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded bg-paper/10">
              <div className="h-full bg-amber2" style={{ width: `${progress * 100}%` }} />
            </div>
            {next && (
              <p className="mt-1 text-xs text-paperdim">
                {next.min - total} pts to {next.label}
              </p>
            )}
          </section>

          <section className="file-card mb-5 p-4">
            <span className="file-tab">Share your verdict</span>
            {card ? (
              <img src={card.url} alt="Your Unfoolable result card" className="mt-2 w-full rounded border border-paper/15" />
            ) : cardError ? (
              <p className="mt-2 text-sm text-paperdim">Could not draw the card on this device. You can still copy the text below.</p>
            ) : (
              <p className="mt-2 text-sm text-paperdim">Developing the photo…</p>
            )}
            <div className="mt-3 grid grid-cols-3 gap-2">
              <button className="btn-primary !px-2" disabled={!card} onClick={share}>
                Share
              </button>
              <button className="btn-ghost !px-2" disabled={!card} onClick={download}>
                Save
              </button>
              <button className="btn-ghost !px-2" onClick={copy}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </section>

          {backendEnabled && board && board.length > 0 && (
            <section className="file-card mb-5 p-4 text-sm">
              <span className="file-tab">Top of this case</span>
              <ol className="mt-1 space-y-1">
                {board.map((r, i) => (
                  <li key={i} className="flex justify-between">
                    <span>
                      {i + 1}. {r.nickname}
                    </span>
                    <span className="text-paperdim">{r.points}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <p className="mb-6 text-center text-sm text-paperdim">
            Next case in <NextCaseCountdown />
          </p>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button className="btn-ghost" onClick={() => go("/archive")}>
          All cases
        </button>
        <button className="btn-ghost" onClick={() => go("/board")}>
          Leaderboard
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-paper/80">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
