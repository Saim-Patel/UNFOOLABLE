import { useEffect, useState } from "react";
import { formatCountdown, msUntilNextIstMidnight } from "../lib/dates";

export function DifficultyDots({ level }: { level: number }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`Difficulty ${level} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`h-2.5 w-2.5 rounded-full border ${n <= level ? "border-amber2 bg-amber2" : "border-paper/40"}`}
        />
      ))}
    </span>
  );
}

export function Stamp({ caught, small = false }: { caught: boolean; small?: boolean }) {
  return (
    <span
      className={`stamp animate-slam ${caught ? "text-caught" : "text-stamp"} ${small ? "!border-[3px] !px-2 !py-0 !text-2xl" : ""}`}
      style={{ transform: "rotate(-8deg)" }}
    >
      {caught ? "Caught" : "Fooled"}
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
    <span className="tabular-nums" aria-label="Time until the next case">
      {formatCountdown(ms)}
    </span>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-paperdim">{children}</p>;
}
