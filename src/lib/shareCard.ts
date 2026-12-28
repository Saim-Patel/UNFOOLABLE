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
const PAPER = "#e8e1d0";
const DIM = "#b9b3a3";
const RED = "#d63b2f";
const GREEN = "#3fae6a";
const AMBER = "#d9a441";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function loadFonts() {
  try {
    await Promise.all([
      document.fonts.load('64px "Special Elite"'),
      document.fonts.load('400 30px "IBM Plex Mono"'),
      document.fonts.load('600 30px "IBM Plex Mono"'),
    ]);
  } catch {
    /* fall back to system monospace */
  }
}

/** Draws the shareable result card. It never reveals which claim was the lie. */
export async function renderShareCard(i: CardInput): Promise<Blob> {
  await loadFonts();
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  const type = '"Special Elite", "Courier New", monospace';
  const mono = '"IBM Plex Mono", "Courier New", monospace';

  // background and faint ruled lines
  ctx.fillStyle = "#0b0b0c";
  ctx.fillRect(0, 0, W, H);
  const vignette = ctx.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 900);
  vignette.addColorStop(0, "rgba(232,225,208,0.06)");
  vignette.addColorStop(1, "rgba(0,0,0,0.0)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(232,225,208,0.04)";
  ctx.lineWidth = 2;
  for (let y = 120; y < H; y += 54) {
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(W - 60, y);
    ctx.stroke();
  }

  // frame
  ctx.strokeStyle = "rgba(232,225,208,0.3)";
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.strokeStyle = "rgba(232,225,208,0.12)";
  ctx.strokeRect(54, 54, W - 108, H - 108);

  // header
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = PAPER;
  ctx.font = `64px ${type}`;
  ctx.textAlign = "left";
  ctx.fillText("UNFOOLABLE", 96, 160);
  ctx.font = `600 32px ${mono}`;
  ctx.fillStyle = DIM;
  ctx.textAlign = "right";
  ctx.fillText(`CASE FILE #${String(i.caseNo).padStart(2, "0")}`, W - 96, 160);
  ctx.strokeStyle = "rgba(232,225,208,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 190);
  ctx.lineTo(W - 96, 190);
  ctx.stroke();

  // category + difficulty dots
  ctx.textAlign = "left";
  ctx.fillStyle = DIM;
  ctx.font = `400 30px ${mono}`;
  ctx.fillText(i.category.toUpperCase(), 96, 250);
  const dotsLeft = W - 96 - 4 * 36 - 11;
  for (let d = 0; d < 5; d++) {
    ctx.beginPath();
    ctx.arc(dotsLeft + d * 36, 240, 11, 0, Math.PI * 2);
    if (d < i.difficulty) {
      ctx.fillStyle = AMBER;
      ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(232,225,208,0.4)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }

  // stamp
  const stampColor = i.caught ? GREEN : RED;
  const stampText = i.caught ? "CAUGHT" : "FOOLED";
  ctx.save();
  ctx.translate(W / 2, 560);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.font = `200px ${type}`;
  const tw = ctx.measureText(stampText).width;
  ctx.strokeStyle = stampColor;
  ctx.fillStyle = stampColor;
  ctx.globalAlpha = 0.95;
  ctx.lineWidth = 14;
  ctx.strokeRect(-tw / 2 - 50, -170, tw + 100, 250);
  ctx.lineWidth = 4;
  ctx.strokeRect(-tw / 2 - 68, -188, tw + 136, 286);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(stampText, 0, 40);
  ctx.restore();

  // points
  ctx.textAlign = "center";
  ctx.fillStyle = PAPER;
  ctx.font = `120px ${type}`;
  ctx.fillText(i.caught ? `+${i.points}` : "0", W / 2, 860);
  ctx.font = `600 34px ${mono}`;
  ctx.fillStyle = DIM;
  ctx.fillText(i.caught ? "POINTS" : i.timedOut ? "TIME RAN OUT" : "POINTS", W / 2, 910);

  // tier + rarity
  let y = 985;
  if (i.caught) {
    ctx.fillStyle = AMBER;
    ctx.font = `48px ${type}`;
    ctx.fillText(i.tierLabel.toUpperCase(), W / 2, y);
    y += 20;
  }
  if (i.rarityLine) {
    ctx.fillStyle = PAPER;
    ctx.font = `400 32px ${mono}`;
    for (const line of wrap(ctx, i.rarityLine, W - 260)) {
      y += 46;
      ctx.fillText(line, W / 2, y);
    }
  }

  // rank
  ctx.fillStyle = DIM;
  ctx.font = `600 34px ${mono}`;
  ctx.fillText(`RANK: ${i.rankLabel.toUpperCase()}`, W / 2, 1140);

  // footer
  ctx.strokeStyle = "rgba(232,225,208,0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 1172);
  ctx.lineTo(W - 96, 1172);
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.font = `46px ${type}`;
  ctx.fillText("AI sounds sure. Can you do better?", W / 2, 1236);
  ctx.fillStyle = DIM;
  ctx.font = `400 30px ${mono}`;
  ctx.fillText(i.siteUrl.replace(/^https?:\/\//, ""), W / 2, 1290);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png");
  });
}
