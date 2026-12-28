import { useEffect, useState } from "react";
import { backendEnabled, fetchAllTimeBoard, fetchCaseBoard } from "../lib/api";
import { getToday } from "../lib/game";
import { go } from "../lib/route";
import { getNickname } from "../lib/storage";
import type { BoardRow } from "../types";

export function Board() {
  const today = getToday();
  const todayN = today.status === "live" ? today.n : null;
  const [tab, setTab] = useState<"case" | "all">(todayN ? "case" : "all");
  const [rows, setRows] = useState<BoardRow[] | null | undefined>(undefined);
  const me = getNickname();

  useEffect(() => {
    if (!backendEnabled) {
      setRows(null);
      return;
    }
    let alive = true;
    setRows(undefined);
    const load = tab === "case" && todayN ? fetchCaseBoard(todayN, 25) : fetchAllTimeBoard(25);
    load.then((r) => alive && setRows(r));
    return () => {
      alive = false;
    };
  }, [tab, todayN]);

  return (
    <div className="animate-rise">
      <h2 className="font-type text-4xl">Leaderboard</h2>

      <div className="mt-5 grid grid-cols-2 gap-2" role="tablist">
        {todayN && (
          <button role="tab" aria-selected={tab === "case"} className={tab === "case" ? "btn-primary" : "btn-ghost"} onClick={() => setTab("case")}>
            Today’s case
          </button>
        )}
        <button
          role="tab"
          aria-selected={tab === "all"}
          className={`${tab === "all" ? "btn-primary" : "btn-ghost"} ${todayN ? "" : "col-span-2"}`}
          onClick={() => setTab("all")}
        >
          All time
        </button>
      </div>

      <section className="file-card mt-6 p-4">
        <span className="file-tab">Top detectives</span>
        {rows === undefined ? (
          <p className="mt-2 text-sm text-paperdim">Pulling the files…</p>
        ) : rows === null ? (
          <p className="mt-2 text-sm text-paperdim">
            {backendEnabled
              ? "The leaderboard could not be reached right now. Try again in a minute."
              : "Leaderboards switch on when the game is connected to its backend. Your own score is still saved on this device."}
          </p>
        ) : rows.length === 0 ? (
          <p className="mt-2 text-sm text-paperdim">Nobody has filed a result yet. Be the first.</p>
        ) : (
          <ol className="mt-2 space-y-1 text-sm">
            {rows.map((r, i) => (
              <li
                key={i}
                className={`flex justify-between rounded px-2 py-1 ${r.nickname === me ? "bg-amber2/15 text-amber2" : ""}`}
              >
                <span>
                  {i + 1}. {r.nickname}
                  {r.cases ? <span className="ml-2 text-xs text-paperdim">{r.cases} cases</span> : null}
                </span>
                <span className="text-paperdim">{r.points}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <button className="btn-ghost mt-6 w-full" onClick={() => go("/")}>
        Back
      </button>
    </div>
  );
}
