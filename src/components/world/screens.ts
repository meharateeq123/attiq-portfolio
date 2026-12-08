import { agentic, impact, profile, work } from "@/config/site";
import type { Draw } from "./textures";

/** Animated pictures for the glass panels. All are drawn on 800 × 500. */

const UI = "Segoe UI, system-ui, sans-serif";
const INK = "#e9eefb";
const SOFT = "#8d97b3";
const CARD = "#1b2135";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - Math.pow(1 - clamp(v), 3);

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 14) {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, Math.max(0, w), h, r);
  c.fill();
}

function text(c: CanvasRenderingContext2D, t: string, x: number, y: number, size = 22, color = INK, weight = 500) {
  c.fillStyle = color;
  c.font = `${weight} ${size}px ${UI}`;
  c.fillText(t, x, y);
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function frame(c: CanvasRenderingContext2D, title: string, accent: string, tag = "") {
  c.fillStyle = "#10142400";
  c.clearRect(0, 0, 800, 500);
  box(c, 0, 0, 800, 500, "#111627", 0);
  box(c, 0, 0, 800, 6, accent, 0);
  text(c, title, 32, 56, 32, INK, 700);
  if (tag) {
    c.font = `600 18px ${UI}`;
    const w = c.measureText(tag).width + 32;
    box(c, 768 - w, 30, w, 34, `${accent}2e`, 17);
    text(c, tag, 784 - w, 53, 18, accent, 600);
  }
}

/** A connector with a bright packet running along it. */
function wire(c: CanvasRenderingContext2D, a: [number, number], b: [number, number], t: number, accent: string) {
  c.strokeStyle = "#3a4466";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
  const k = t % 1;
  dot(c, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 8, accent);
}

function node(c: CanvasRenderingContext2D, x: number, y: number, label: string, accent: string, lit: boolean, w = 170) {
  box(c, x - w / 2, y - 34, w, 68, lit ? accent : CARD);
  c.textAlign = "center";
  text(c, label, x, y + 8, 22, lit ? "#0b1020" : INK, 700);
  c.textAlign = "left";
}

/* --- about: the shape of an agent system ------------------------------- */
export const drawArchitecture =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "How I turn an idea into a system", accent);
    const P: [number, number][] = [
      [120, 270],
      [400, 270],
      [400, 130],
      [400, 420],
      [680, 270],
    ];
    const step = Math.floor(time * 1.1) % 5;
    wire(c, P[0], P[1], time * 0.7, accent);
    wire(c, P[1], P[2], time * 0.9, accent);
    wire(c, P[3], P[1], time * 0.8 + 0.4, accent);
    wire(c, P[1], P[4], time * 0.7 + 0.5, accent);
    ["Idea", "AI Agent", "Tools & APIs", "Your data", "Product"].forEach((l, i) =>
      node(c, P[i][0], P[i][1], l, accent, step === i, i === 1 ? 200 : 170),
    );
  };

/* --- what I build ------------------------------------------------------ */
export const drawAgentCard =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "AI Agents", accent, "running");
    const tasks = ["Understand the goal", "Plan the steps", "Call the tools", "Report back"];
    const n = (time * 0.9) % 5.5;
    tasks.forEach((t, i) => {
      const y = 100 + i * 94;
      box(c, 32, y, 736, 76, CARD);
      const done = n > i + 1;
      dot(c, 78, y + 38, 18, done ? "#3ecf8e" : n > i ? accent : "#323a58");
      if (done) text(c, "✓", 68, y + 47, 24, "#0b1020", 800);
      text(c, t, 118, y + 47, 27);
      if (n > i && !done) box(c, 480, y + 33, 250 * (n - i), 10, accent, 5);
    });
  };

export const drawFlowCard =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "Automations", accent, "every hour");
    const P: [number, number][] = [
      [140, 160],
      [400, 160],
      [660, 160],
      [660, 370],
      [400, 370],
    ];
    const step = Math.floor(time * 1.4) % 5;
    for (let i = 0; i < 4; i++) wire(c, P[i], P[i + 1], time * 1.1, accent);
    ["New email", "Read it", "Sort it", "Update sheet", "Send reply"].forEach((l, i) =>
      node(c, P[i][0], P[i][1], l, accent, step === i),
    );
  };

export const drawRagCard =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "RAG Systems", accent, "cited");
    const t = time % 7;
    const q = "What is our refund policy?";
    box(c, 32, 92, 736, 66, CARD);
    text(c, q.slice(0, Math.floor(t * 18)), 56, 134, 26);
    ["policy.pdf", "faq.md", "terms.docx"].forEach((f, i) => {
      const k = ease((t - 1.6 - i * 0.3) * 2);
      c.globalAlpha = k;
      box(c, 32 + i * 250, 184 + (1 - k) * 30, 236, 108, CARD);
      text(c, f, 52 + i * 250, 220 + (1 - k) * 30, 21, accent, 700);
      for (let l = 0; l < 3; l++) box(c, 52 + i * 250, 236 + l * 16 + (1 - k) * 30, 190 - l * 30, 8, "#39415f", 4);
      c.globalAlpha = 1;
    });
    box(c, 32, 318, 736, 150, "#222a45");
    const lines = ["Refunds are accepted within the period set in the", "policy, once the request has been checked.", "Source: policy.pdf"];
    let left = Math.max(0, (t - 2.8) * 45);
    lines.forEach((l, i) => {
      text(c, l.slice(0, Math.floor(left)), 56, 362 + i * 40, 25, i === 2 ? accent : INK);
      left = Math.max(0, left - l.length);
    });
  };

export const drawAppCard =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "Full-Stack Apps", accent, "deployed");
    box(c, 32, 90, 736, 386, "#f4f6fb");
    box(c, 32, 90, 150, 386, "#1d2338");
    for (let i = 0; i < 5; i++) box(c, 52, 126 + i * 46, 108, 14, i === Math.floor(time) % 5 ? accent : "#3b4466", 7);
    for (let i = 0; i < 3; i++) {
      box(c, 204 + i * 184, 112, 166, 84, "#fff");
      box(c, 222 + i * 184, 134, 74, 12, "#b9c0d6", 6);
      box(c, 222 + i * 184, 164, 40 + 80 * ease(((time + i * 0.7) % 4) / 2), 16, accent, 8);
    }
    box(c, 204, 214, 542, 240, "#fff");
    for (let i = 0; i < 11; i++) {
      const h = 60 + 120 * Math.abs(Math.sin(time * 0.8 + i * 0.7));
      box(c, 226 + i * 46, 432 - h, 28, h, accent, 6);
    }
  };

/* --- agentic loop ------------------------------------------------------ */
/** Seconds the robot arm takes to sort one cube. */
export const CYCLE = 5;

export const drawLoop =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "Agent loop", accent, "live");
    // In step with the arm: one turn of the loop per cube.
    const active = Math.floor(((time % CYCLE) / CYCLE) * 4);
    const P: [number, number][] = [
      [400, 135],
      [640, 280],
      [400, 425],
      [160, 280],
    ];
    P.forEach((p, i) => wire(c, p, P[(i + 1) % 4], time * 0.8, accent));
    agentic.steps.forEach((s, i) => node(c, P[i][0], P[i][1], `${s.k} ${s.title}`, accent, active === i, 190));
  };

/* --- projects ---------------------------------------------------------- */
/** Stand-in footage: a landscape the camera pans across. `kind` picks the shot. */
function shot(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, kind: number, pan = 0) {
  const looks = [
    ["#1d3557", "#f4a261", "#3d405b", "#1b1d2e"],
    ["#4a90c2", "#cfe8f3", "#4f772d", "#22331d"],
    ["#0b1026", "#5a4e8c", "#25244a", "#0e0e1f"],
    ["#264653", "#e9c46a", "#8a5a44", "#3a241c"],
  ][kind % 4];
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h * 0.75);
  sky.addColorStop(0, looks[0]);
  sky.addColorStop(1, looks[1]);
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  const sx = x + w * (0.68 - pan * 0.12);
  const glow = c.createRadialGradient(sx, y + h * 0.46, 0, sx, y + h * 0.46, h * 0.4);
  glow.addColorStop(0, "rgba(255,240,205,0.95)");
  glow.addColorStop(0.2, "rgba(255,215,150,0.55)");
  glow.addColorStop(1, "rgba(255,200,130,0)");
  c.fillStyle = glow;
  c.fillRect(x, y, w, h);
  [
    [0.56, 0.2, looks[2], 0.25],
    [0.72, 0.14, looks[2], 0.55],
    [0.86, 0.09, looks[3], 1],
  ].forEach(([base, rise, color, speed], layer) => {
    c.globalAlpha = layer === 0 ? 0.65 : 1;
    c.fillStyle = color as string;
    c.beginPath();
    c.moveTo(x, y + h);
    for (let i = 0; i <= 40; i++) {
      const u = (i / 40) * 5 + pan * (speed as number) * 2 + layer * 7 + kind * 3;
      const n = Math.sin(u * 1.7) * 0.6 + Math.sin(u * 4.3) * 0.25 + Math.sin(u * 11) * 0.08;
      c.lineTo(x + (i / 40) * w, y + h * ((base as number) - n * (rise as number)));
    }
    c.lineTo(x + w, y + h);
    c.fill();
    c.globalAlpha = 1;
  });
  c.restore();
}

const stamp = (s: number) => `00:00:${String(Math.floor(s)).padStart(2, "0")}:${String(Math.floor((s % 1) * 30)).padStart(2, "0")}`;

/** A full editing suite: media bin, viewer, inspector and a four-track timeline. */
const video: Draw = (c, time) => {
  const seconds = (time * 1.6) % 24;
  const head = seconds / 24;
  const kind = Math.floor(head * 4);

  box(c, 0, 0, 800, 500, "#1c1d21", 0);
  box(c, 0, 0, 800, 30, "#111214", 0);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => dot(c, 18 + i * 18, 15, 5, col));
  text(c, "File   Edit   Clip   Sequence   Effects", 80, 20, 12, "#b8bbc2", 400);
  text(c, "Lavithe Video Editor", 350, 20, 13, "#fff", 600);
  box(c, 716, 6, 70, 19, "#3d7bfd", 4);
  text(c, "Export", 732, 20, 12, "#fff", 600);

  // media bin
  box(c, 6, 36, 176, 226, "#26272c", 5);
  text(c, "Media", 14, 54, 12, "#fff", 600);
  ["intro.mp4", "valley.mp4", "night.mp4", "ridge.mp4", "voice.wav", "music.mp3"].forEach((name, i) => {
    const x = 14 + (i % 2) * 82;
    const y = 62 + Math.floor(i / 2) * 66;
    if (i < 4) shot(c, x, y, 76, 44, i);
    else {
      box(c, x, y, 76, 44, "#183b33", 3);
      for (let k = 0; k < 24; k++) {
        const a = 4 + Math.abs(Math.sin(k * 1.9 + i)) * 15;
        box(c, x + 3 + k * 3, y + 22 - a, 2, a * 2, "#4ade9a", 1);
      }
    }
    if (i === kind) {
      c.strokeStyle = "#3d7bfd";
      c.lineWidth = 2;
      c.strokeRect(x - 1, y - 1, 78, 46);
    }
    text(c, name, x, y + 57, 10, "#a6a9b1", 400);
  });

  // viewer
  box(c, 188, 36, 436, 226, "#0c0c0e", 5);
  shot(c, 224, 42, 364, 190, kind, (seconds % 6) / 6);
  c.textAlign = "center";
  text(c, ["Chapter one", "Into the valley", "Night falls", "The ridge"][kind], 406, 216, 15, "#fff", 600);
  c.textAlign = "left";
  text(c, stamp(seconds), 198, 252, 12, "#58a6ff", 600);
  text(c, "⏮   ◀   ❚❚   ▶   ⏭", 356, 252, 13, "#e4e6eb", 400);
  text(c, stamp(24), 550, 252, 12, "#8b8f99", 400);

  // inspector
  box(c, 630, 36, 164, 226, "#26272c", 5);
  text(c, "Inspector", 640, 54, 12, "#fff", 600);
  [
    ["Scale", 0.62],
    ["Position", 0.45],
    ["Opacity", 0.92],
    ["Exposure", 0.55],
    ["Contrast", 0.6],
    ["Saturation", 0.7],
    ["Volume", 0.75],
  ].forEach(([label, v], i) => {
    const y = 76 + i * 26;
    text(c, label as string, 640, y, 11, "#a6a9b1", 400);
    box(c, 640, y + 7, 144, 3, "#43454d", 2);
    box(c, 640, y + 7, 144 * (v as number), 3, "#3d7bfd", 2);
    dot(c, 640 + 144 * (v as number), y + 8, 5, "#e4e6eb");
  });

  // timeline
  box(c, 6, 268, 788, 226, "#212227", 5);
  const X = 66;
  const W = 720;
  for (let s = 0; s <= 24; s++) {
    box(c, X + (s / 24) * W, 288, 1, s % 4 ? 5 : 10, "#6b6e78", 0);
    if (s % 4 === 0 && s < 24) text(c, `00:${String(s).padStart(2, "0")}`, X + (s / 24) * W + 3, 284, 10, "#8b8f99", 400);
  }
  ["V2", "V1", "A1", "A2"].forEach((track, i) => {
    const y = 302 + i * 47;
    box(c, 12, y, 48, 43, "#2d2f36", 3);
    text(c, track, 18, y + 18, 12, "#fff", 600);
    text(c, i < 2 ? "◉ 🔒" : "M  S", 18, y + 35, 10, "#8b8f99", 400);
    box(c, X, y, W, 43, "#191a1e", 2);
  });
  // titles
  [
    [0.5, 4, "Title: Chapter one"],
    [12.2, 3.4, "Title: Night falls"],
  ].forEach(([from, len, label]) => {
    const x = X + ((from as number) / 24) * W;
    box(c, x, 304, ((len as number) / 24) * W, 39, "#8e5bd9", 3);
    text(c, label as string, x + 6, 327, 11, "#fff", 600);
  });
  // picture clips, each filled with its own frames
  ["intro.mp4", "valley.mp4", "night.mp4", "ridge.mp4"].forEach((name, i) => {
    const x = X + (i / 4) * W + 1;
    const w = W / 4 - 2;
    for (let f = 0; f < 4; f++) shot(c, x + (f * w) / 4, 349, w / 4 - 1, 43, i, f * 0.2);
    box(c, x, 349, w, 13, "rgba(20,40,90,0.82)", 0);
    text(c, name, x + 5, 359, 10, "#fff", 600);
  });
  // sound
  [
    [396, "#1f6f52", "#7ef0b4", 3.1, "voice.wav"],
    [443, "#6b4a1e", "#ffc56b", 1.3, "music.mp3"],
  ].forEach(([y, bg, wave, seed, name]) => {
    box(c, X + 1, (y as number) + 0, W - 2, 41, bg as string, 3);
    for (let k = 0; k < 238; k++) {
      const a = 2 + Math.abs(Math.sin(k * (seed as number)) * Math.sin(k * 0.13 + (seed as number))) * 15;
      box(c, X + 3 + k * 3, (y as number) + 22 - a, 2, a * 2, wave as string, 1);
    }
    text(c, name as string, X + 6, (y as number) + 12, 10, "#fff", 600);
  });
  // playhead
  const px = X + head * W;
  box(c, px - 1, 288, 2, 200, "#ff4d5e", 0);
  c.fillStyle = "#ff4d5e";
  c.beginPath();
  c.moveTo(px - 7, 280);
  c.lineTo(px + 7, 280);
  c.lineTo(px, 292);
  c.fill();
};

/** The Bloom Bunkers home page, scrolling inside a browser window. */
const bloom: Draw = (c, time) => {
  box(c, 0, 0, 800, 500, "#ffffff", 0);
  const roll = (Math.sin(time * 0.45 - Math.PI / 2) + 1) * 95;
  c.save();
  c.beginPath();
  c.rect(0, 52, 800, 448);
  c.clip();
  c.translate(0, -roll);
  box(c, 0, 52, 800, 300, "#0b0d0c", 0);
  text(c, "Where every", 44, 168, 58, "#f5f5f7", 800);
  text(c, "mind blooms.", 44, 232, 58, "#4da3ff", 800);
  text(c, "A warm, safe school where children play, learn and grow.", 44, 272, 18, "#a1a1a6");
  box(c, 44, 294, 150, 38, "#1652d9", 19);
  text(c, "Book a visit", 70, 319, 17, "#ffffff", 700);
  for (let i = 0; i < 4; i++) dot(c, 640 + Math.cos(time + i * 1.6) * 62, 196 + Math.sin(time + i * 1.6) * 62, 24 - i * 3, ["#38d6f5", "#6cb8ff", "#7c8cff", "#1652d9"][i]);
  text(c, "Why Bloom Bunkers.", 44, 396, 30, "#0a0a0b", 800);
  ["Learn", "Discipline", "Enjoy"].forEach((t, i) => {
    box(c, 44 + i * 242, 418, 226, 130, "#f5f5f7", 16);
    dot(c, 76 + i * 242, 452, 14, ["#1652d9", "#38d6f5", "#7c8cff"][i]);
    text(c, t, 64 + i * 242, 500, 24, "#0a0a0b", 700);
    box(c, 64 + i * 242, 516, 160, 8, "#d2d2d7", 4);
  });
  box(c, 0, 566, 800, 130, "#1652d9", 0);
  text(c, "Come see it.", 44, 622, 34, "#ffffff", 800);
  c.restore();
  box(c, 0, 0, 800, 52, "#e8e8ed", 0);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((k, i) => dot(c, 26 + i * 22, 26, 7, k));
  box(c, 220, 10, 360, 32, "#ffffff", 16);
  text(c, "bloombunkers.com", 316, 32, 17, "#3a3a3c", 600);
};

const portal: Draw = (c, time) => {
  ["Projects", "Clients", "Tasks"].forEach((l, i) => {
    box(c, 32 + i * 250, 82, 236, 108, CARD);
    text(c, l, 52 + i * 250, 118, 20, SOFT);
    box(c, 52 + i * 250, 140, 60 + 130 * ease(((time + i) % 5) / 2), 20, ["#5b8def", "#3ecf8e", "#f0a43c"][i], 10);
  });
  box(c, 32, 208, 736, 268, CARD);
  c.strokeStyle = "#7aa2ff";
  c.lineWidth = 5;
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const x = 60 + i * 11.4;
    const y = 380 - i * 1.8 - Math.sin(i * 0.35 + time * 1.4) * 34 - Math.sin(i * 0.11) * 20;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
};

const career: Draw = (c, time) => {
  const n = (time * 0.6) % 5;
  c.strokeStyle = "#39415f";
  c.lineWidth = 6;
  c.beginPath();
  c.moveTo(80, 130);
  c.lineTo(80, 430);
  c.stroke();
  ["Where you are", "Skills to learn", "Projects to build", "Your dream role"].forEach((l, i) => {
    const y = 130 + i * 100;
    const on = n > i;
    dot(c, 80, y, 22, on ? "#3ecf8e" : "#39415f");
    box(c, 130, y - 36, 638, 72, on ? "#222c4a" : CARD);
    text(c, l, 156, y + 9, 27, on ? INK : SOFT, 600);
    box(c, 520, y - 5, 220 * ease(n - i), 10, "#3ecf8e", 5);
  });
};

const assistant: Draw = (c, time) => {
  const n = (time * 0.7) % 6;
  [
    ["Remind me about the report on Friday", true],
    ["Done. Friday at 10:00.", false],
    ["Summarise my unread emails", true],
    ["Two need a reply. The rest are updates.", false],
  ].forEach(([line, mine], i) => {
    const k = ease((n - i) * 2);
    if (k <= 0) return;
    c.font = `500 25px ${UI}`;
    const w = c.measureText(line as string).width + 48;
    const x = mine ? 768 - w : 32;
    const y = 88 + i * 96 + (1 - k) * 26;
    c.globalAlpha = k;
    box(c, x, y, w, 72, mine ? "#3d6fe0" : CARD, 28);
    text(c, line as string, x + 24, y + 45, 25);
    c.globalAlpha = 1;
  });
};

const student: Draw = (c, time) => {
  ["Web Development", "Databases", "Algorithms", "Artificial Intelligence"].forEach((l, i) => {
    const x = 32 + (i % 2) * 374;
    const y = 84 + Math.floor(i / 2) * 200;
    const col = ["#5b8def", "#3ecf8e", "#f0a43c", "#a98bff"][i];
    box(c, x, y, 362, 186, CARD);
    box(c, x + 20, y + 20, 60, 60, col, 16);
    text(c, l, x + 20, y + 122, 25, INK, 700);
    box(c, x + 20, y + 146, 322, 14, "#333b5a", 7);
    box(c, x + 20, y + 146, (110 + i * 55) * ease(((time + i * 0.5) % 6) / 2), 14, col, 7);
  });
};

const portfolio: Draw = (c, time) => {
  // A small flight past the desks of this very site.
  box(c, 32, 80, 736, 396, "#07090f");
  const shift = (time * 90) % 300;
  for (let i = -1; i < 4; i++) {
    const x = 80 + i * 300 - shift + 100;
    c.save();
    c.beginPath();
    c.rect(32, 80, 736, 396);
    c.clip();
    box(c, x, 350, 210, 18, "#3b4466", 6);
    box(c, x + 30, 368, 8, 70, "#2a3150", 2);
    box(c, x + 172, 368, 8, 70, "#2a3150", 2);
    box(c, x + 40, 220, 130, 110, "#1d2742", 10);
    for (let l = 0; l < 5; l++) box(c, x + 54, 238 + l * 17, 40 + ((l * 37) % 60), 8, "#7aa2ff", 4);
    c.restore();
  }
  text(c, "Scroll. The camera flies.", 56, 130, 28, INK, 700);
};

const SCENES = [video, bloom, portal, career, assistant, student, portfolio];

/** Project `i`, animated, under its own title. */
export const drawProject =
  (i: number, accent: string): Draw =>
  (c, time) => {
    const p = work.projects[i];
    // The editor fills its screen like the real application would.
    if (i === 0) return video(c, time);
    frame(c, p.title, accent, p.tags[0]);
    SCENES[i](c, time + i);
  };

/* --- stack, impact, contact -------------------------------------------- */
/* --- coursework: a small network learning ------------------------------ */
export const drawNeural =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "Training a neural network", accent, "Machine Learning");
    const layers = [3, 5, 5, 2];
    const at = (l: number, n: number): [number, number] => [80 + l * 128, 270 + (n - (layers[l] - 1) / 2) * 66];
    const front = (time * 1.3) % 4;
    for (let l = 0; l < 3; l++)
      for (let a = 0; a < layers[l]; a++)
        for (let b = 0; b < layers[l + 1]; b++) {
          const p = at(l, a);
          const q = at(l + 1, b);
          const lit = Math.floor(front) === l && (a + b) % 2 === 0;
          c.strokeStyle = lit ? accent : "#2c3554";
          c.lineWidth = lit ? 2.5 : 1.5;
          c.beginPath();
          c.moveTo(...p);
          c.lineTo(...q);
          c.stroke();
          if (lit) dot(c, p[0] + (q[0] - p[0]) * (front % 1), p[1] + (q[1] - p[1]) * (front % 1), 4, "#ffffff");
        }
    layers.forEach((count, l) => {
      for (let n = 0; n < count; n++) {
        const [x, y] = at(l, n);
        dot(c, x, y, 19, Math.round(front) === l ? accent : "#3a4466");
        dot(c, x, y, 11, "#111627");
      }
    });
    // the loss falling, epoch after epoch
    const done = (time % 8) / 8;
    box(c, 520, 110, 250, 330, CARD);
    text(c, "Loss", 540, 148, 22, INK, 700);
    c.strokeStyle = accent;
    c.lineWidth = 4;
    c.beginPath();
    for (let i = 0; i <= 60 * done; i++) {
      const x = 540 + i * 3.5;
      const y = 180 + (1 - Math.exp(-i / 14)) * 170 + Math.sin(i * 1.7) * 7 * Math.exp(-i / 30);
      if (i === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    text(c, `Epoch ${Math.floor(done * 50) + 1} / 50`, 540, 396, 20, SOFT, 600);
    text(c, `Accuracy ${(62 + 34 * (1 - Math.exp(-done * 4))).toFixed(1)}%`, 540, 424, 20, accent, 700);
  };

export const drawRoadmap =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "The journey", accent);
    const k = clamp((time % 6) / 4) * 3;
    const P: [number, number][] = [
      [110, 400],
      [300, 330],
      [500, 250],
      [690, 150],
    ];
    c.lineWidth = 7;
    for (let i = 0; i < 3; i++) {
      const part = clamp(k - i);
      for (const [to, col] of [
        [1, "#333b5a"],
        [part, accent],
      ] as const) {
        c.strokeStyle = col;
        c.beginPath();
        c.moveTo(...P[i]);
        c.lineTo(P[i][0] + (P[i + 1][0] - P[i][0]) * to, P[i][1] + (P[i + 1][1] - P[i][1]) * to);
        c.stroke();
      }
    }
    impact.timeline.forEach((m, i) => {
      const [x, y] = P[i];
      const on = k >= i - 0.02;
      dot(c, x, y, on ? 20 : 13, on ? accent : "#39415f");
      c.textAlign = "center";
      text(c, m.when, x, y - 58, 34, on ? INK : SOFT, 800);
      text(c, m.title, x, y - 28, 19, on ? accent : SOFT, 600);
      c.textAlign = "left";
    });
  };

export const drawCompose =
  (accent: string): Draw =>
  (c, time) => {
    frame(c, "New message", accent, "draft");
    const rows = [`To: ${profile.email}`, "Subject: Let's build something"];
    rows.forEach((r, i) => {
      box(c, 32, 90 + i * 70, 736, 56, CARD);
      text(c, r, 52, 127 + i * 70, 24);
    });
    box(c, 32, 234, 736, 170, CARD);
    let left = (time % 8) * 28;
    ["Hi Attiq,", "I have a workflow that should run on its own.", "Can we talk this week?"].forEach((l, i) => {
      text(c, l.slice(0, Math.max(0, Math.floor(left))), 52, 280 + i * 46, 25);
      left -= l.length;
    });
    box(c, 600, 422, 168, 54, left > 0 ? accent : "#333b5a", 27);
    text(c, "Send  ➤", 636, 457, 24, left > 0 ? "#0b1020" : SOFT, 700);
  };

/** Soft coloured light behind a panel or a desk. */
export const drawGlow =
  (accent: string): Draw =>
  (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, `${accent}88`);
    g.addColorStop(0.5, `${accent}2a`);
    g.addColorStop(1, `${accent}00`);
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  };
