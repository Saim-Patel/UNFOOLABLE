import { MAX_CASE_POINTS, formatLy } from "./scoring";
import type { Attempt, DailyMission } from "../types";

export interface MissionCardInput {
  mission: DailyMission;
  rankLabel: string;
  streak: number;
  siteUrl: string;
}

export interface CardInput {
  caseNo: number;
  caught: boolean;
  timedOut: boolean;
  points: number;
  tierLabel: string;
  rankLabel: string;
  category: string;
  difficulty: number;
  rarityLine: string | null;
  siteUrl: string;
}

const W = 1080;
const H = 1350;

function drawSpaceBg(ctx: CanvasRenderingContext2D) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#04060e");
  bg.addColorStop(0.5, "#0a1026");
  bg.addColorStop(1, "#04060e");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const cyanGlow = ctx.createRadialGradient(W * 0.25, H * 0.15, 20, W * 0.25, H * 0.15, 580);
  cyanGlow.addColorStop(0, "rgba(56,189,248,0.22)");
  cyanGlow.addColorStop(1, "rgba(56,189,248,0)");
  ctx.fillStyle = cyanGlow;
  ctx.fillRect(0, 0, W, H);

  const violetGlow = ctx.createRadialGradient(W * 0.85, H * 0.3, 20, W * 0.85, H * 0.3, 520);
  violetGlow.addColorStop(0, "rgba(139,92,246,0.22)");
  violetGlow.addColorStop(1, "rgba(139,92,246,0)");
  ctx.fillStyle = violetGlow;
  ctx.fillRect(0, 0, W, H);

  const goldGlow = ctx.createRadialGradient(W * 0.5, H * 0.82, 20, W * 0.5, H * 0.82, 460);
  goldGlow.addColorStop(0, "rgba(251,191,36,0.12)");
  goldGlow.addColorStop(1, "rgba(251,191,36,0)");
  ctx.fillStyle = goldGlow;
  ctx.fillRect(0, 0, W, H);

  // Subtle deterministic starfield
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = rand() * 2.1 + 0.5;
    const a = rand() * 0.7 + 0.15;
    ctx.beginPath();
    ctx.fillStyle = `rgba(226,238,255,${a})`;
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Premium outer frame
  ctx.strokeStyle = "rgba(56,189,248,0.28)";
  ctx.lineWidth = 3;
  ctx.strokeRect(42, 42, W - 84, H - 84);
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 56, W - 112, H - 112);
}

/** Builds a Wordle/Krillion-style spoiler-free share string for the 10-question daily mission. */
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
    `UNFOOLABLE · Mission #${String(mission.missionNo).padStart(3, "0")}`,
    `🚀 ${formatLy(mission.totalLy)} (${mission.totalPoints}/1000 pts)`,
    `🎯 ${mission.caughtCount}/10 AI lies caught`,
    row1,
    row2,
    `Can you fly further? ${siteUrl}`,
  ].join("\n");
}

/** Draws a luxury Deep-Space Mission share card (never reveals any answers). */
export async function renderMissionCard(i: MissionCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  const display = '"Orbitron", "Space Grotesk", "IBM Plex Mono", sans-serif';
  const mono = '"IBM Plex Mono", monospace';

  drawSpaceBg(ctx);

  // Header
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#eef4ff";
  ctx.font = `900 54px ${display}`;
  ctx.fillText("UNFOOLABLE", 92, 148);

  ctx.textAlign = "right";
  ctx.fillStyle = "#38bdf8";
  ctx.font = `600 28px ${mono}`;
  ctx.fillText(`MISSION #${String(i.mission.missionNo).padStart(3, "0")}`, W - 92, 142);

  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(92, 182);
  ctx.lineTo(W - 92, 182);
  ctx.stroke();

  // Hero distance metric
  ctx.textAlign = "center";
  ctx.fillStyle = "#8ea0c0";
  ctx.font = `600 24px ${mono}`;
  ctx.fillText("DEEP-SPACE DISTANCE REACHED", W / 2, 272);

  const distGrad = ctx.createLinearGradient(220, 0, W - 220, 0);
  distGrad.addColorStop(0, "#bae6fd");
  distGrad.addColorStop(0.5, "#ffffff");
  distGrad.addColorStop(1, "#fde68a");
  ctx.fillStyle = distGrad;
  ctx.font = `900 112px ${display}`;
  ctx.fillText(formatLy(i.mission.totalLy), W / 2, 396);

  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 30px ${mono}`;
  ctx.fillText(
    `${i.mission.totalPoints} / 1,000 PTS  ·  ${i.mission.caughtCount}/10 LIES CAUGHT`,
    W / 2,
    458,
  );

  // Ascent chart box
  const bx = 92;
  const by = 528;
  const bw = W - 184;
  const bh = 380;
  ctx.fillStyle = "rgba(12,18,36,0.78)";
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = "rgba(56,189,248,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(bx, by, bw, bh);

  const gx = bx + 54;
  const gy = by + 64;
  const gw = bw - 108;
  const gh = bh - 120;

  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 1.5;
  for (let s = 0; s <= 4; s++) {
    const yy = gy + (gh / 4) * s;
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
    return { x, y, color: a?.breakdown?.tier.color ?? "#475569", idx };
  });

  // Area fill
  const fillGrad = ctx.createLinearGradient(0, gy, 0, gy + gh);
  fillGrad.addColorStop(0, "rgba(56,189,248,0.38)");
  fillGrad.addColorStop(1, "rgba(139,92,246,0.02)");
  ctx.beginPath();
  ctx.moveTo(pts[0].x, gy + gh);
  pts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, gy + gh);
  ctx.closePath();
  ctx.fillStyle = fillGrad;
  ctx.fill();

  // Line
  const lineGrad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  lineGrad.addColorStop(0, "#38bdf8");
  lineGrad.addColorStop(0.5, "#a78bfa");
  lineGrad.addColorStop(1, "#fbbf24");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 6;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();

  // Nodes
  pts.forEach((p) => {
    ctx.beginPath();
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.28;
    ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.fillStyle = p.color;
    ctx.arc(p.x, p.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#04060e";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = "#8ea0c0";
    ctx.font = `600 20px ${mono}`;
    ctx.textAlign = "center";
    ctx.fillText(String(p.idx + 1).padStart(2, "0"), p.x, gy + gh + 36);
  });

  // Rank & streak pills
  ctx.textAlign = "center";
  ctx.fillStyle = "#fbbf24";
  ctx.font = `700 40px ${display}`;
  ctx.fillText(`RANK: ${i.rankLabel.toUpperCase()}`, W / 2, 1004);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = `500 28px ${mono}`;
  ctx.fillText(
    i.streak > 0 ? `🔥 ${i.streak}-DAY FLIGHT STREAK` : "DAILY DEEP-SPACE TRANSMISSION LOG",
    W / 2,
    1060,
  );

  // Footer
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(92, 1142);
  ctx.lineTo(W - 92, 1142);
  ctx.stroke();

  ctx.fillStyle = "#eef4ff";
  ctx.font = `700 34px ${display}`;
  ctx.fillText("10 AI LIES. CAN YOU FLY FURTHER?", W / 2, 1212);

  ctx.fillStyle = "#38bdf8";
  ctx.font = `500 26px ${mono}`;
  ctx.fillText(i.siteUrl.replace(/^https?:\/\//, ""), W / 2, 1266);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png");
  });
}

/** Single archive-case share card fallback. */
export async function renderShareCard(i: CardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  const display = '"Orbitron", "IBM Plex Mono", sans-serif';
  const mono = '"IBM Plex Mono", monospace';

  drawSpaceBg(ctx);

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#eef4ff";
  ctx.font = `900 54px ${display}`;
  ctx.fillText("UNFOOLABLE", 92, 150);

  ctx.textAlign = "right";
  ctx.fillStyle = "#38bdf8";
  ctx.font = `600 28px ${mono}`;
  ctx.fillText(`FILE #${String(i.caseNo).padStart(2, "0")}`, W - 92, 145);

  const stampColor = i.caught ? "#34d399" : "#f43f5e";
  ctx.save();
  ctx.translate(W / 2, 540);
  ctx.rotate((-6 * Math.PI) / 180);
  ctx.font = `900 150px ${display}`;
  const label = i.caught ? "LOCKED" : "FOOLED";
  const tw = ctx.measureText(label).width;
  ctx.strokeStyle = stampColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(-tw / 2 - 44, -140, tw + 88, 210);
  ctx.fillStyle = stampColor;
  ctx.textAlign = "center";
  ctx.fillText(label, 0, 26);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.fillStyle = "#eef4ff";
  ctx.font = `900 110px ${display}`;
  ctx.fillText(i.caught ? formatLy(i.points * 10) : "0 ly", W / 2, 860);

  ctx.fillStyle = "#fbbf24";
  ctx.font = `700 40px ${display}`;
  ctx.fillText(i.tierLabel.toUpperCase(), W / 2, 950);

  ctx.fillStyle = "#8ea0c0";
  ctx.font = `500 28px ${mono}`;
  ctx.fillText(`${i.category.toUpperCase()}  ·  RANK: ${i.rankLabel.toUpperCase()}`, W / 2, 1080);
  ctx.fillText(i.siteUrl.replace(/^https?:\/\//, ""), W / 2, 1250);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png");
  });
}
