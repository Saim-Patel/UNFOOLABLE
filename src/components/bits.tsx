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
          className={`h-1.5 w-1.5 rounded-full ${n <= level ? "bg-amber2" : "bg-line"}`}
        />
      ))}
    </span>
  );
}

export function Stamp({ caught, small = false }: { caught: boolean; small?: boolean }) {
  return (
    <span
      className={`inline-block rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-[0.12em] ${
        caught
          ? "border-caught/40 bg-caught/10 text-caught"
          : "border-stamp/40 bg-stamp/10 text-stamp"
      } ${small ? "px-2 py-0.5 text-[10px]" : ""}`}
    >
      {caught ? "Caught" : "Missed"}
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
    <span className="font-mono tabular-nums text-paper" aria-label="Time until next mission">
      {formatCountdown(ms)}
    </span>
  );
}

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
            title={`#${idx + 1}: ${isDone ? formatLy(a.ly) : isCurrent ? "Current" : "Upcoming"}`}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              isCurrent ? "bg-amber2" : isDone ? "" : "bg-line"
            }`}
            style={isDone ? { backgroundColor: color } : undefined}
          />
        );
      })}
    </div>
  );
}

export function AscentChart({
  puzzleIds,
  attempts,
}: {
  puzzleIds: number[];
  attempts: Record<number, Attempt>;
}) {
  const width = 520;
  const height = 160;
  const padX = 22;
  const padTop = 18;
  const padBottom = 26;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const points = puzzleIds.map((pid, i) => {
    const a = attempts[pid];
    const pts = a?.finished ? a.points : 0;
    const x = padX + (innerW / Math.max(1, DAILY_COUNT - 1)) * i;
    const y = padTop + innerH - (pts / MAX_CASE_POINTS) * innerH;
    const color = a?.breakdown?.tier.color ?? "#334155";
    return { i, x, y, pts, ly: pts * 10, color, label: a?.breakdown?.tier.label ?? "—" };
  });

  const lineD = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="w-full rounded-xl border border-line bg-[#0b101b] p-3">
      <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-paperdim">
        <span>Flight curve</span>
        <span>0–1,000 ly</span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="10-transmission flight curve">
        {[0, 0.5, 1].map((g) => {
          const y = padTop + innerH * (1 - g);
          return (
            <line
              key={g}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#1f2a3e"
              strokeWidth="1"
              strokeDasharray={g === 0 ? undefined : "3 4"}
            />
          );
        })}

        <path d={lineD} fill="none" stroke="#f5b841" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p) => (
          <g key={p.i}>
            <circle cx={p.x} cy={p.y} r="4.5" fill={p.color} stroke="#0b101b" strokeWidth="2">
              <title>{`#${p.i + 1}: ${formatLy(p.ly)} (${p.label})`}</title>
            </circle>
            <text
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              fill="#64748b"
              fontSize="10"
              fontFamily='"IBM Plex Mono", monospace'
            >
              {p.i + 1}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
