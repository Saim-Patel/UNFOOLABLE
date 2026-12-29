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
      <div className="mx-auto flex min-h-screen w-full max-w-[560px] flex-col px-5 pb-12 pt-5">
        <header className="mb-8 flex items-center justify-between">
          <button
            onClick={() => go("/")}
            className="flex items-center gap-2 text-base font-extrabold tracking-tight text-paper transition hover:opacity-85"
            aria-label="Home"
          >
            <span className="h-2 w-2 rounded-full bg-amber2" />
            <span>unfoolable</span>
          </button>
          <nav className="flex items-center gap-5 text-xs font-medium text-paperdim">
            <button onClick={() => go("/archive")} className={`transition hover:text-paper ${route.name === "archive" ? "text-paper" : ""}`}>
              Archive
            </button>
            <button onClick={() => go("/board")} className={`transition hover:text-paper ${route.name === "board" ? "text-paper" : ""}`}>
              Log
            </button>
            <button onClick={() => go("/how")} className={`transition hover:text-paper ${route.name === "how" ? "text-paper" : ""}`}>
              Rules
            </button>
          </nav>
        </header>

        <main className="flex-1">{body}</main>

        <footer className="mt-14 text-center text-[11px] text-paperdim/60">
          Every claim verified against a primary source.
        </footer>
      </div>
    </>
  );
}
