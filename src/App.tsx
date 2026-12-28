import { Archive } from "./screens/Archive";
import { Board } from "./screens/Board";
import { CaseScreen } from "./screens/Case";
import { Home } from "./screens/Home";
import { How } from "./screens/How";
import { getPuzzle, getToday, isUnlocked } from "./lib/game";
import { go, useRoute } from "./lib/route";

export default function App() {
  const route = useRoute();

  let body: React.ReactNode;
  switch (route.name) {
    case "case": {
      const puzzle = getPuzzle(route.id);
      if (!puzzle || !isUnlocked(puzzle.id, getToday())) {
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
    <div className="mx-auto min-h-screen w-full max-w-xl px-4 pb-10 pt-4">
      {route.name !== "home" && (
        <button
          onClick={() => go("/")}
          className="mb-4 font-type text-lg tracking-widest text-paperdim transition hover:text-paper"
          aria-label="Back to home"
        >
          ← UNFOOLABLE
        </button>
      )}
      {body}
      <footer className="mt-12 text-center text-[11px] uppercase tracking-[0.2em] text-paper/30">
        Every claim is checked against a source. Open the source after each case.
      </footer>
    </div>
  );
}
