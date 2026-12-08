import * as THREE from "three";

/** Everything printed on a screen or surface is drawn here on a canvas. */

const UI = "Segoe UI, system-ui, sans-serif";
const MONO = "Consolas, Menlo, monospace";

export type Draw = (c: CanvasRenderingContext2D, time: number) => void;

export function makeTexture(width: number, height: number, draw: Draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  draw(ctx, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, ctx };
}

const CODE = `import { Agent, tool } from "./agent";
import { retrieve } from "./rag";

const search = tool("search_docs", async (query: string) => {
  const hits = await retrieve(query, { topK: 6 });
  return hits.map((h) => ({ text: h.text, source: h.url }));
});

export const assistant = new Agent({
  model: process.env.MODEL,
  tools: [search, sendEmail, createTicket],
  instructions: "Answer from the documents. Cite sources.",
});

export async function run(goal: string) {
  let state = await assistant.perceive(goal);

  while (!state.done) {
    const plan = await assistant.reason(state);
    const result = await assistant.act(plan, { retries: 3 });
    state = await assistant.learn(state, result);
  }

  return state.answer;
}

app.post("/api/agent", async (req, res) => {
  const { goal } = req.body;
  const answer = await run(goal);
  res.json({ answer });
});
`.split("\n");

const TOKEN = /("[^"]*")|\b(import|from|const|let|export|async|await|return|while|new|function)\b|(\w+)(?=\()|(\/\/.*)/g;
const LENGTH = CODE.reduce((n, l) => n + l.length + 1, 0);

/** An editor window with the code being typed, scrolling as it grows. */
export const drawEditor: Draw = (c, time) => {
  const W = c.canvas.width;
  const H = c.canvas.height;
  c.fillStyle = "#1e1f26";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#17181e";
  c.fillRect(0, 0, W, 46);
  c.fillRect(0, 46, 150, H);
  ["#ff5f57", "#febc2e", "#28c840"].forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(26 + i * 24, 23, 7, 0, Math.PI * 2);
    c.fill();
  });
  c.font = `18px ${UI}`;
  c.fillStyle = "#d7dae5";
  c.fillText("agent.ts", 176, 29);
  c.fillStyle = "#7a7f91";
  ["src", "  agent.ts", "  rag.ts", "  tools.ts", "  server.ts", "package.json"].forEach((f, i) =>
    c.fillText(f, 18, 84 + i * 30),
  );

  const typed = (time * 38) % (LENGTH + 160);
  const lines: string[] = [];
  let left = typed;
  for (const line of CODE) {
    if (left < 0) break;
    lines.push(line.slice(0, Math.floor(left)));
    left -= line.length + 1;
  }
  const visible = Math.floor((H - 70) / 27);
  const first = Math.max(0, lines.length - visible);
  c.font = `19px ${MONO}`;
  const cw = c.measureText("M").width;
  lines.slice(first).forEach((line, row) => {
    const y = 78 + row * 27;
    c.fillStyle = "#525768";
    c.fillText(String(first + row + 1).padStart(2), 164, y);
    const x = 208;
    c.fillStyle = "#cdd3e3";
    c.fillText(line, x, y);
    for (const m of line.matchAll(TOKEN)) {
      c.fillStyle = m[1] ? "#9ccf8a" : m[2] ? "#c792ea" : m[3] ? "#7cb4ff" : "#6a7185";
      const word = m[0];
      c.fillText(word, x + m.index * cw, y);
    }
  });
  if (Math.floor(time * 2) % 2 === 0) {
    const last = lines.length - 1 - first;
    c.fillStyle = "#e8ecf8";
    c.fillRect(208 + (lines[lines.length - 1]?.length ?? 0) * cw + 2, 62 + last * 27, 10, 21);
  }
};

const LOG = [
  ["$", "agent run --goal \"answer the support inbox\""],
  ["perceive", "reading 1 new message and its history"],
  ["reason", "plan: search docs, draft reply, open ticket"],
  ["act", "search_docs(\"refund policy\")  ok"],
  ["act", "draft_reply()  ok"],
  ["act", "create_ticket()  failed, retrying"],
  ["act", "create_ticket()  ok"],
  ["learn", "saved outcome for the next run"],
  ["done", "reply ready for review"],
];

/** A terminal printing the perceive, reason, act, learn loop. */
export const drawTerminal: Draw = (c, time) => {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = "#101218";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#181b23";
  c.fillRect(0, 0, W, 46);
  c.fillStyle = "#8b91a5";
  c.font = `18px ${UI}`;
  c.fillText("Terminal", 20, 29);
  const n = Math.floor((time * 1.3) % (LOG.length + 3)) + 1;
  c.font = `22px ${MONO}`;
  LOG.slice(0, n).forEach(([tag, text], i) => {
    const y = 92 + i * 46;
    c.fillStyle = tag === "done" ? "#8fd48a" : tag === "$" ? "#e8ecf8" : "#7cb4ff";
    c.fillText(tag, 26, y);
    c.fillStyle = "#c4cadb";
    c.fillText(text, 160, y);
  });
};

function appWindow(c: CanvasRenderingContext2D, title: string, side: readonly string[]) {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = "#f4f5f8";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#1d2030";
  c.fillRect(0, 0, 190, H);
  c.fillStyle = "#ffffff";
  c.font = `600 21px ${UI}`;
  c.fillText(title, 18, 40);
  c.font = `18px ${UI}`;
  side.forEach((s, i) => {
    if (i === 0) {
      c.fillStyle = "#33384f";
      c.fillRect(8, 68, 174, 36);
    }
    c.fillStyle = i === 0 ? "#fff" : "#9aa0b8";
    c.fillText(s, 20, 92 + i * 44);
  });
}

function card(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill = "#ffffff") {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, 10);
  c.fill();
}

const text = (c: CanvasRenderingContext2D, t: string, x: number, y: number, size = 18, color = "#252a3d", weight = 400) => {
  c.fillStyle = color;
  c.font = `${weight} ${size}px ${UI}`;
  c.fillText(t, x, y);
};

/** A believable screen for each project, in the order they are listed. */
export const PROJECT_SCREENS: Draw[] = [
  (c) => {
    appWindow(c, "Video Editor", ["Media", "Titles", "Audio", "Export"]);
    card(c, 214, 24, 560, 250, "#14161f");
    const g = c.createLinearGradient(214, 24, 774, 274);
    g.addColorStop(0, "#35507a");
    g.addColorStop(1, "#c98b5e");
    card(c, 300, 44, 390, 208, g as unknown as string);
    ["#5b8def", "#47b39a", "#e0a54a"].forEach((col, row) => {
      let x = 214;
      [150, 96, 190, 108].forEach((w, i) => {
        card(c, x, 300 + row * 56, w - (row * 14 + i * 3), 44, col);
        x += w - row * 14 + 6;
      });
    });
    c.fillStyle = "#e5484d";
    c.fillRect(430, 288, 3, 182);
  },
  (c) => {
    appWindow(c, "Lavithe", ["Overview", "Projects", "Clients", "Settings"]);
    text(c, "Overview", 216, 52, 28, "#252a3d", 600);
    ["Projects", "Clients", "Tasks"].forEach((t, i) => {
      card(c, 216 + i * 188, 74, 172, 104);
      text(c, t, 234 + i * 188, 108, 17, "#6a7088");
      card(c, 234 + i * 188, 128, 90 + i * 14, 12, "#5b8def");
      card(c, 234 + i * 188, 148, 130, 10, "#e3e6ee");
    });
    card(c, 216, 196, 548, 280);
    for (let i = 0; i < 6; i++) {
      card(c, 236, 220 + i * 42, 150 + (i % 3) * 30, 14, "#c9cedd");
      card(c, 470, 220 + i * 42, 110, 14, "#e3e6ee");
      card(c, 660, 216 + i * 42, 80, 22, i % 3 ? "#d4efe3" : "#fbe8c8");
    }
  },
  (c) => {
    appWindow(c, "CareerPilot", ["My path", "Skills", "Jobs", "Profile"]);
    text(c, "Your next steps", 216, 52, 28, "#252a3d", 600);
    ["Assess current skills", "Close the TypeScript gap", "Build a portfolio project", "Prepare for interviews"].forEach((t, i) => {
      card(c, 216, 76 + i * 98, 548, 82);
      c.fillStyle = i < 2 ? "#3aa675" : "#c9cedd";
      c.beginPath();
      c.arc(254, 117 + i * 98, 15, 0, Math.PI * 2);
      c.fill();
      text(c, t, 290, 112 + i * 98, 21, "#252a3d", 600);
      card(c, 290, 126 + i * 98, 300 - i * 30, 10, "#e3e6ee");
    });
  },
  (c) => {
    appWindow(c, "Assistant", ["Chat", "Reminders", "Notes", "Settings"]);
    const bubble = (t: string, y: number, mine: boolean) => {
      c.font = `19px ${UI}`;
      const w = c.measureText(t).width + 40;
      card(c, mine ? 770 - w : 216, y, w, 52, mine ? "#3d6fe0" : "#ffffff");
      text(c, t, (mine ? 770 - w : 216) + 20, y + 33, 19, mine ? "#fff" : "#252a3d");
    };
    bubble("Remind me to send the report on Friday", 40, true);
    bubble("Done. Friday at 10:00, with last week's file.", 112, false);
    bubble("Summarise my unread emails", 200, true);
    bubble("Two need a reply. The rest are updates.", 272, false);
    card(c, 216, 420, 554, 52);
    text(c, "Ask anything…", 236, 453, 19, "#9aa0b8");
  },
  (c) => {
    appWindow(c, "Student Portal", ["Courses", "Records", "Progress", "Messages"]);
    text(c, "My courses", 216, 52, 28, "#252a3d", 600);
    ["Web Development", "Databases", "Algorithms", "Artificial Intelligence"].forEach((t, i) => {
      const x = 216 + (i % 2) * 280;
      const y = 76 + Math.floor(i / 2) * 196;
      card(c, x, y, 264, 178);
      card(c, x, y, 264, 62, ["#5b8def", "#47b39a", "#e0a54a", "#9a7be0"][i]);
      text(c, t, x + 18, y + 100, 20, "#252a3d", 600);
      card(c, x + 18, y + 132, 228, 12, "#e3e6ee");
      card(c, x + 18, y + 132, 80 + i * 36, 12, "#3aa675");
    });
  },
  drawEditor,
];

/** Planned and finished work as columns of cards. */
export const drawBoard: Draw = (c) => {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = "#f4f5f8";
  c.fillRect(0, 0, W, H);
  [
    ["2023", "Started Learning"],
    ["2024", "Real Projects"],
    ["Now", "Building AI Systems"],
    ["Next", "Greater Impact"],
  ].forEach(([when, what], i) => {
    const x = 20 + i * 194;
    card(c, x, 24, 178, 452, "#e7e9f0");
    text(c, when, x + 16, 62, 26, "#252a3d", 700);
    card(c, x + 12, 84, 154, 96);
    text(c, what.split(" ")[0], x + 24, 122, 19, "#252a3d", 600);
    text(c, what.split(" ").slice(1).join(" "), x + 24, 150, 19, "#252a3d", 600);
    for (let k = 0; k < 3 - Math.max(0, i - 1); k++) {
      card(c, x + 12, 196 + k * 84, 154, 68);
      card(c, x + 24, 214 + k * 84, 120, 10, "#c9cedd");
      card(c, x + 24, 236 + k * 84, 76, 10, i < 3 ? "#9fd8bd" : "#c9d8fb");
    }
  });
};

/** The chat on the phone. */
export const drawPhone = (lines: readonly string[]): Draw => (c) => {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = "#f4f5f8";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#1d2030";
  c.fillRect(0, 0, W, 90);
  text(c, "Agent", 26, 58, 30, "#fff", 600);
  lines.forEach((l, i) => {
    const mine = i % 2 === 0;
    card(c, mine ? 70 : 20, 116 + i * 96, W - 90, 76, mine ? "#3d6fe0" : "#ffffff");
    text(c, l, (mine ? 70 : 20) + 20, 162 + i * 96, 24, mine ? "#fff" : "#252a3d");
  });
};

/** An open notebook: the plan of an agent, sketched in pen. */
export const drawNotebook: Draw = (c) => {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = "#f3eee1";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(70,110,170,0.25)";
  c.lineWidth = 2;
  for (let y = 70; y < H; y += 46) {
    c.beginPath();
    c.moveTo(30, y);
    c.lineTo(W - 30, y);
    c.stroke();
  }
  c.fillStyle = "rgba(0,0,0,0.18)";
  c.fillRect(W / 2 - 3, 0, 6, H);

  const ink = "#23325c";
  const hand = (t: string, x: number, y: number, size = 38) => {
    c.fillStyle = ink;
    c.font = `${size}px "Segoe Print", "Comic Sans MS", cursive`;
    c.fillText(t, x, y);
  };
  hand("Ideas → systems", 60, 110, 46);
  ["- read the problem", "- sketch the flow", "- build the agent", "- test with real data", "- ship, then improve"].forEach(
    (t, i) => hand(t, 60, 200 + i * 78, 34),
  );

  c.strokeStyle = ink;
  c.lineWidth = 3;
  ["user", "agent", "tools", "answer"].forEach((t, i) => {
    const y = 80 + i * 138;
    c.strokeRect(640, y, 240, 82);
    hand(t, 700, y + 54);
    if (i < 3) {
      c.beginPath();
      c.moveTo(760, y + 82);
      c.lineTo(760, y + 136);
      c.lineTo(748, y + 118);
      c.moveTo(760, y + 136);
      c.lineTo(772, y + 118);
      c.stroke();
    }
  });
};

/** The little title card under a print. */
export const drawCaption = (title: string): Draw => (c) => {
  c.fillStyle = "#f3f0e9";
  c.fillRect(0, 0, 512, 64);
  c.fillStyle = "#252523";
  c.font = `600 34px Georgia, serif`;
  c.textAlign = "center";
  c.fillText(title, 256, 44, 490);
};

export const drawWood: Draw = (c) => {
  const { width: W, height: H } = c.canvas;
  c.fillStyle = "#6b4a32";
  c.fillRect(0, 0, W, H);
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 900; i++) {
    c.strokeStyle = rand() > 0.5 ? "rgba(40,24,14,0.22)" : "rgba(190,140,100,0.12)";
    c.lineWidth = 0.5 + rand() * 2.5;
    const y = rand() * H;
    const x = rand() * W;
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 120, y + rand() * 8 - 4, x + 260, y + rand() * 8 - 4, x + 380, y + rand() * 6 - 3);
    c.stroke();
  }
};

/** Soft darkness under an object, which is what seats it on a surface. */
export const drawShadow: Draw = (c) => {
  const { width: W } = c.canvas;
  const g = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  g.addColorStop(0, "rgba(0,0,0,0.7)");
  g.addColorStop(0.55, "rgba(0,0,0,0.35)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, W);
};
