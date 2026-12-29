import { Starfield } from "./components/Starfield";
import { Archive } from "./screens/Archive";
import { Board } from "./screens/Board";
import { CaseScreen } from "./screens/Case";
import { Home } from "./screens/Home";
import { How } from "./screens/How";
import { MissionScreen } from "./screens/Mission";
import { getPuzzle, isUnlocked } from "./lib/game";
import { go, useRoute } from "./lib/route";

export default function App() {
  const route = useRoute();

  let body: React.ReactNode;
  switch (route.name) {
    case "mission":
      body = <MissionScreen />;
      break;
    case "case": {
      const puzzle = getPuzzle(route.id);
      if (!puzzle || !isUnlocked(puzzle.id)) {
        body = <Home />;
      } else {
        body = <CaseScreen puzzle={puzzle} />;
      }
      break;
    }
    case "archive":
      body = <Archive />;
      break;
    case "board":
      body = <Board />;
      break;
    case "how":
      body = <How />;
      break;
    default:
      body = <Home />;
  }

  return (
    <>
      <Starfield />
      <div className="relative mx-auto min-h-screen w-full max-w-2xl px-4 pb-14 pt-4 sm:px-6">
        {route.name !== "home" && (
          <header className="mb-5 flex items-center justify-between">
            <button
              onClick={() => go("/")}
              className="group flex items-center gap-2 font-display text-sm font-bold tracking-[0.22em] text-paperdim transition hover:text-paper"
              aria-label="Back to command deck"
            >
              <span className="transition group-hover:-translate-x-0.5">←</span>
              <span>UNFOOLABLE</span>
            </button>
            <button
              onClick={() => go("/mission")}
              className="rounded-full border border-cyan2/30 bg-cyan2/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan2 transition hover:bg-cyan2/20"
            >
              Daily Mission
            </button>
          </header>
        )}
        {body}
        <footer className="mt-14 text-center font-mono text-[10px] uppercase tracking-[0.22em] text-paperdim/60">
          10 daily transmissions · Every claim verified against primary sources
        </footer>
      </div>
    </>
  );
}
