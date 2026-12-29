import { MAX_CASE_POINTS, formatLy } from "./scoring";
import type { Attempt, DailyMission } from "../types";

export interface MissionCardInput {
  mission: DailyMission;
  rankLabel: string;
  streak: number;
  siteUrl: string;
}

const W = 1080;
const H = 1350;

/** Builds a spoiler-free Krillion-style share text for the 10-question daily mission. */
export function missionShareText(mission: DailyMission, siteUrl: string): string {
  const row1 = mission.puzzleIds
    .slice(0, 5)
    .map((id) => mission.attempts[id]?.breakdown?.tier.emoji ?? "⬛")
    .join("");
  const row2 = mission.puzzleIds
    .slice(5, 10)
    .map((id) => mission.attempts[id]?.breakdown?.tier.emoji ?? "⬛")
    .join("");
  return [
    `unfoolable #${String(mission.missionNo).padStart(3, "0")}`,
    `${formatLy(mission.totalLy)} · ${mission.caughtCount}/10 caught`,
    row1,
    row2,
    siteUrl,
  ].join("\n");
}

/** Crisp, matte editorial mission share card (no neon glow, never spoils answers). */
export async function renderMissionCard(i: MissionCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  const sans = '"Plus Jakarta Sans", system-ui, sans-serif';
  const mono = '"IBM Plex Mono", monospace';

  // Flat calm night sky
  ctx.fillStyle = "#080c14";
  ctx.fillRect(0, 0, W, H);

  // Subtle sparse pinpoint stars
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let s = 0; s < 55; s++) {
    ctx.beginPath();
    ctx.fillStyle = `rgba(241,245,249,${(rand() * 0.3 + 0.08).toFixed(3)})`;
    ctx.arc(rand() * W, rand() * H, rand() > 0.85 ? 2 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hairline border
  ctx.strokeStyle = "#223048";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // Header
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#f5b841";
  ctx.beginPath();
  ctx.arc(108, 128, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f1f5f9";
  ctx.font = `800 44px ${sans}`;
  ctx.fillText("unfoolable", 132, 142);

  ctx.textAlign = "right";
  ctx.fillStyle = "#8b98b0";
  ctx.font = `500 28px ${mono}`;
  ctx.fillText(`#${String(i.mission.missionNo).padStart(3, "0")}`, W - 96, 140);

  // Hero metric
  ctx.textAlign = "center";
  ctx.fillStyle = "#8b98b0";
  ctx.font = `500 26px ${sans}`;
  ctx.fillText("Distance reached", W / 2, 290);

  ctx.fillStyle = "#f1f5f9";
  ctx.font = `500 124px ${mono}`;
  ctx.fillText(formatLy(i.mission.totalLy), W / 2, 428);

  ctx.fillStyle = "#8b98b0";
  ctx.font = `500 30px ${mono}`;
  ctx.fillText(`${i.mission.caughtCount} / 10 caught  ·  ${i.mission.totalPoints} pts`, W / 2, 492);

  // Matte flight curve box
  const bx = 96;
  const by = 568;
  const bw = W - 192;
  const bh = 380;
  ctx.fillStyle = "#101724";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "#223048";
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);

  const gx = bx + 56;
  const gy = by + 64;
  const gw = bw - 112;
  const gh = bh - 120;

  ctx.strokeStyle = "#1f2a3e";
  ctx.lineWidth = 1.5;
  for (let s = 0; s <= 2; s++) {
    const yy = gy + (gh / 2) * s;
    ctx.beginPath();
    ctx.moveTo(gx, yy);
    ctx.lineTo(gx + gw, yy);
    ctx.stroke();
  }

  const pts = i.mission.puzzleIds.map((pid, idx) => {
    const a: Attempt | undefined = i.mission.attempts[pid];
    const score = a?.finished ? a.points : 0;
    const x = gx + (gw / Math.max(1, i.mission.puzzleIds.length - 1)) * idx;
    const y = gy + gh - (score / MAX_CASE_POINTS) * gh;
    return { x, y, color: a?.breakdown?.tier.color ?? "#334155", idx };
  });

  ctx.strokeStyle = "#f5b841";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  pts.forEach((p) => {
    ctx.beginPath();
    ctx.fillStyle = p.color;
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#101724";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = `500 22px ${mono}`;
    ctx.textAlign = "center";
    ctx.fillText(String(p.idx + 1), p.x, gy + gh + 38);
  });

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "#f1f5f9";
  ctx.font = `600 32px ${sans}`;
  ctx.fillText(
    i.streak > 0 ? `${i.rankLabel}  ·  ${i.streak}-day streak` : i.rankLabel,
    W / 2,
    1055,
  );

  ctx.fillStyle = "#8b98b0";
  ctx.font = `400 26px ${mono}`;
  ctx.fillText(i.siteUrl.replace(/^https?:\/\//, ""), W / 2, 1230);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png");
  });
}
