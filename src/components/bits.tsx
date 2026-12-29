import { useEffect, useState } from "react";
import { formatCountdown, msUntilNextIstMidnight } from "../lib/dates";
import { DAILY_COUNT, MAX_CASE_POINTS, formatLy } from "../lib/scoring";
import type { Attempt } from "../types";

export function DifficultyDots({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-1" role="img" aria-label={`Difficulty ${level} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`h-2 w-2 rounded-full transition ${
            n <= level
              ? "bg-amber2 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
              : "border border-white/25 bg-transparent"
          }`}
        />
      ))}
    </span>
  );
}

export function Stamp({ caught, small = false }: { caught: boolean; small?: boolean }) {
  return (
    <span
      className={`stamp animate-slam ${
        caught ? "border-caught text-caught" : "border-stamp text-stamp"
      } ${small ? "!rounded-md !border-2 !px-2 !py-0.5 !text-xs !tracking-[0.14em] !shadow-none" : ""}`}
      style={{ transform: "rotate(-4deg)" }}
    >
      {caught ? "LOCKED" : "FOOLED"}
    </span>
  );
}

export function NextCaseCountdown() {
  const [ms, setMs] = useState(msUntilNextIstMidnight());
  useEffect(() => {
    const id = setInterval(() => setMs(msUntilNextIstMidnight()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="tabular-nums text-cyan2" aria-label="Time until next mission">
      {formatCountdown(ms)}
    </span>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-paperdim">{children}</p>;
}

/** 10-node horizontal orbital trajectory bar showing progress through today's mission. */
export function OrbitTracker({
  puzzleIds,
  attempts,
  currentIndex,
}: {
  puzzleIds: number[];
  attempts: Record<number, Attempt>;
  currentIndex: number;
}) {
  return (
    <div className="flex items-center gap-1.5" role="list" aria-label="Mission progress">
      {puzzleIds.map((pid, idx) => {
        const a = attempts[pid];
        const isDone = a?.finished;
        const isCurrent = idx === currentIndex && !isDone;
        const color = isDone && a?.breakdown ? a.breakdown.tier.color : undefined;
        return (
          <div
            key={pid}
            role="listitem"
            title={`Transmission ${idx + 1}: ${isDone ? `${a.points} pts` : isCurrent ? "Active" : "Pending"}`}
            className={`relative h-2.5 flex-1 overflow-hidden rounded-full transition-all duration-300 ${
              isCurrent
                ? "bg-cyan2/30 ring-1 ring-cyan2"
                : isDone
                  ? ""
                  : "bg-white/10"
            }`}
            style={isDone ? { backgroundColor: color, boxShadow: `0 0 10px ${color}80` } : undefined}
          >
            {isCurrent && (
              <span className="absolute inset-0 animate-pulse-glow rounded-full bg-cyan2/60" />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Glowing SVG ascent curve plotting all 10 daily transmissions (Krillion-inspired in space). */
export function AscentChart({
  puzzleIds,
  attempts,
}: {
  puzzleIds: number[];
  attempts: Record<number, Attempt>;
}) {
  const width = 560;
  const height = 180;
  const padX = 28;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const points = puzzleIds.map((pid, i) => {
    const a = attempts[pid];
    const pts = a?.finished ? a.points : 0;
    const x = padX + (innerW / Math.max(1, DAILY_COUNT - 1)) * i;
    const y = padTop + innerH - (pts / MAX_CASE_POINTS) * innerH;
    const color = a?.breakdown?.tier.color ?? "#475569";
    return { i, x, y, pts, ly: pts * 10, color, label: a?.breakdown?.tier.label ?? "Pending" };
  });

  const lineD = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
  const areaD = `${lineD} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`;

  return (
    <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-black/30 p-3">
      <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-paperdim">
        <span>Flight Trajectory</span>
        <span>0 — 1,000 ly / transmission</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="10-transmission ascent curve">
        <defs>
          <linearGradient id="ascentFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="ascentLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#a78bfa" />
            <stop offset="100%" stopColor="#fbbf24" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const y = padTop + innerH * (1 - g);
          return (
            <line
              key={g}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray={g === 0 ? undefined : "4 4"}
            />
          );
        })}

        <path d={areaD} fill="url(#ascentFill)" />
        <path d={lineD} fill="none" stroke="url(#ascentLine)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p) => (
          <g key={p.i}>
            <circle cx={p.x} cy={p.y} r="7" fill={p.color} opacity="0.22" />
            <circle cx={p.x} cy={p.y} r="4.2" fill={p.color} stroke="#04060e" strokeWidth="1.5">
              <title>{`T${p.i + 1}: ${formatLy(p.ly)} (${p.label})`}</title>
            </circle>
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              fill="#8ea0c0"
              fontSize="10"
              fontFamily='"IBM Plex Mono", monospace'
            >
              {String(p.i + 1).padStart(2, "0")}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
