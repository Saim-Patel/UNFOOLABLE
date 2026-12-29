import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "mission" }
  | { name: "case"; id: number }
  | { name: "archive" }
  | { name: "board" }
  | { name: "how" };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "mission") return { name: "mission" };
  if (parts[0] === "case" && Number.isInteger(Number(parts[1]))) return { name: "case", id: Number(parts[1]) };
  if (parts[0] === "archive") return { name: "archive" };
  if (parts[0] === "board") return { name: "board" };
  if (parts[0] === "how") return { name: "how" };
  return { name: "home" };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}

export function go(path: string): void {
  window.location.hash = path;
}
