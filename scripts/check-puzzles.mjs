// Quick sanity check you can run after editing src/data/puzzles.json:  npm run check:puzzles
import { readFileSync } from "node:fs";

const data = JSON.parse(readFileSync(new URL("../src/data/puzzles.json", import.meta.url), "utf8"));
let problems = 0;
const fail = (id, msg) => {
  problems++;
  console.error(`Case #${id}: ${msg}`);
};

data.forEach((p, i) => {
  if (p.id !== i + 1) fail(p.id, `id should be ${i + 1}`);
  if (!Array.isArray(p.claims) || p.claims.length !== 5) fail(p.id, "needs exactly 5 claims");
  if (!(p.lie >= 0 && p.lie < 5)) fail(p.id, "lie must be 0-4");
  if (!p.source?.url?.startsWith("https://")) fail(p.id, "source url must be https");
  if (!p.truth || !p.lesson) fail(p.id, "needs truth and lesson");
  if (!Array.isArray(p.interrogation) || p.interrogation.length !== 3) fail(p.id, "needs 3 interrogation items");
  if (p.proof?.options?.length !== 3) fail(p.id, "needs 3 proof options");
});

console.log(problems ? `${problems} problem(s) found` : `OK: ${data.length} cases look well-formed`);
process.exit(problems ? 1 : 0);
