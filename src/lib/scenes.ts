// WEAVER's pictures: cloth appliqué held down with kantha running stitch.
// Plain canvas calls only, so the same code draws in the browser and on the server.
import type { SceneName } from "./types";

export const W = 720;
export const H = 1280;

export type Ctx = CanvasRenderingContext2D;
export type Surface = { width: number; height: number; getContext(type: "2d"): Ctx | null };
export type MakeSurface = (w: number, h: number) => Surface;

export const C = {
  ivory: "#F4EAD9", cream: "#FBF5EA", sand: "#E3CFAE", ink: "#2B2724", brown: "#7A5942", bark: "#5A4031",
  terracotta: "#B9573A", rust: "#93402B", rose: "#D09A85", mustard: "#D7A046", leaf: "#717C4C", moss: "#505C3C",
  indigo: "#3E5366", dusk: "#6F8290", mist: "#B9C3BF", night: "#252D3C", deep: "#1C2230",
};

type Patch = { d: 0 | 1 | 2 | 3; fill: string; path: (c: Ctx) => void; stitch?: string; len?: number };
type Scene = { sky: string; patches: Patch[]; live?: (c: Ctx, t: number) => void };

export const poly = (...p: number[]) => (c: Ctx) => {
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
};
export const box = (x: number, y: number, w: number, h: number, r = 6) => (c: Ctx) => c.roundRect(x, y, w, h, r);
export const disc = (x: number, y: number, r: number) => (c: Ctx) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); };
export const oval = (x: number, y: number, a: number, b: number, rot = 0) => (c: Ctx) => {
  c.moveTo(x + a * Math.cos(rot), y + a * Math.sin(rot)); c.ellipse(x, y, a, b, rot, 0, Math.PI * 2);
};
/** Ground: a soft hill running off both edges and the bottom. */
const hill = (l: number, m: number, r: number) => (c: Ctx) => {
  c.moveTo(-60, l); c.bezierCurveTo(160, m, 420, m, W + 60, r); c.lineTo(W + 60, H + 60); c.lineTo(-60, H + 60); c.closePath();
};
const cloud = (x: number, y: number, s: number) => (c: Ctx) => {
  c.moveTo(x - 90 * s, y); c.bezierCurveTo(x - 110 * s, y - 50 * s, x - 50 * s, y - 60 * s, x - 40 * s, y - 45 * s);
  c.bezierCurveTo(x - 20 * s, y - 95 * s, x + 50 * s, y - 85 * s, x + 50 * s, y - 45 * s);
  c.bezierCurveTo(x + 100 * s, y - 60 * s, x + 115 * s, y, x + 85 * s, y); c.closePath();
};
export const leaf = (x: number, y: number, s: number, rot: number) => (c: Ctx) => {
  const p = (a: number, b: number): [number, number] => [x + (a * Math.cos(rot) - b * Math.sin(rot)) * s, y + (a * Math.sin(rot) + b * Math.cos(rot)) * s];
  c.moveTo(...p(0, 0)); c.quadraticCurveTo(...p(20, -16), ...p(52, 0)); c.quadraticCurveTo(...p(20, 16), ...p(0, 0)); c.closePath();
};
export const pot = (x: number, y: number, s: number) => (c: Ctx) => {
  c.moveTo(x - 46 * s, y - 92 * s); c.lineTo(x + 46 * s, y - 92 * s); c.lineTo(x + 34 * s, y - 72 * s);
  c.bezierCurveTo(x + 92 * s, y - 52 * s, x + 74 * s, y, x + 34 * s, y); c.lineTo(x - 34 * s, y);
  c.bezierCurveTo(x - 74 * s, y, x - 92 * s, y - 52 * s, x - 34 * s, y - 72 * s); c.closePath();
};

const glow = (c: Ctx, x: number, y: number, r: number, color: string, a: number) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, color.slice(0, 7) + "00");
  c.save(); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
};
const flame = (c: Ctx, x: number, y: number, s: number, t: number, seed: number) => {
  const f = 1 + 0.1 * Math.sin(t * 7 + seed) + 0.06 * Math.sin(t * 13 + seed * 2);
  glow(c, x, y - 16 * s, 80 * s, "#F2B552", 0.35 * f);
  c.fillStyle = "#EFB14C"; c.beginPath(); c.moveTo(x, y);
  c.quadraticCurveTo(x - 15 * s, y - 18 * s, x + 2 * Math.sin(t * 5 + seed), y - 44 * s * f); c.quadraticCurveTo(x + 15 * s, y - 18 * s, x, y); c.fill();
};
const steam = (c: Ctx, x: number, y: number, t: number) => {
  c.save(); c.strokeStyle = C.cream; c.lineWidth = 5; c.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.22 + i / 3) % 1; const yy = y - k * 130;
    c.globalAlpha = 0.55 * Math.sin(Math.PI * k); c.beginPath(); c.moveTo(x + (i - 1) * 22, yy);
    c.bezierCurveTo(x + (i - 1) * 22 + 20, yy - 20, x + (i - 1) * 22 - 20, yy - 38, x + (i - 1) * 22 + 6, yy - 60); c.stroke();
  }
  c.restore();
};
const birds = (c: Ctx, t: number, x: number, y: number, color: string) => {
  c.save(); c.strokeStyle = color; c.lineWidth = 4; c.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const bx = x + i * 46 + t * 9, by = y + ((i * 37) % 50) - t * 2, f = 9 * Math.sin(t * 5 + i * 1.7);
    c.beginPath(); c.moveTo(bx - 16, by - f); c.quadraticCurveTo(bx - 6, by - 5, bx, by); c.quadraticCurveTo(bx + 6, by - 5, bx + 16, by - f); c.stroke();
  }
  c.restore();
};
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));

export const SCENE_ART: Record<SceneName, Scene> = {
  home: { sky: "#EBCFA6", patches: [
    { d: 0, fill: C.mustard, path: disc(540, 300, 92), stitch: C.cream, len: 540 },
    { d: 1, fill: C.rose, path: hill(640, 560, 660), stitch: C.cream },
    { d: 2, fill: C.leaf, path: disc(110, 600, 104), stitch: C.ivory, len: 610 }, { d: 2, fill: C.bark, path: box(98, 640, 24, 180) },
    { d: 2, fill: C.cream, path: box(210, 560, 370, 270, 4), stitch: C.terracotta, len: 1180 },
    { d: 2, fill: C.terracotta, path: poly(168, 572, 262, 436, 532, 436, 624, 572), stitch: C.ivory, len: 1040 },
    { d: 2, fill: C.indigo, path: box(355, 650, 84, 180, 42), stitch: C.ivory, len: 440 },
    { d: 2, fill: C.mustard, path: box(248, 650, 66, 76, 4), stitch: C.brown, len: 280 }, { d: 2, fill: C.mustard, path: box(480, 650, 66, 76, 4), stitch: C.brown, len: 280 },
    { d: 3, fill: C.brown, path: hill(830, 796, 836), stitch: C.sand },
    { d: 3, fill: C.rust, path: poly(560, 900, 574, 812, 666, 812, 680, 900), stitch: C.ivory, len: 360 },
    ...many(5, (i) => ({ d: 3 as const, fill: C.moss, path: leaf(620, 812, 1.35, -Math.PI / 2 + (i - 2) * 0.5) })),
  ], live: (c, t) => birds(c, t, 150, 330, C.brown) },

  kitchen: { sky: "#D9A981", patches: [
    { d: 0, fill: C.bark, path: box(420, 220, 220, 260, 6), stitch: C.sand, len: 960 },
    ...[[434, 234], [536, 234], [434, 356], [536, 356]].map(([x, y]) => ({ d: 0 as const, fill: "#EBCFA6", path: box(x, y, 90, 110, 3) })),
    { d: 0, fill: C.terracotta, path: (c) => { c.moveTo(434, 344); c.lineTo(434, 300); c.arc(470, 344, 36, Math.PI, 0); c.closePath(); } },
    { d: 1, fill: C.bark, path: box(50, 430, 310, 18, 3) },
    { d: 1, fill: C.terracotta, path: pot(110, 430, 0.75), stitch: C.ivory, len: 420 }, { d: 1, fill: C.indigo, path: box(180, 344, 62, 86, 10), stitch: C.ivory, len: 270 },
    { d: 1, fill: C.leaf, path: box(262, 362, 62, 68, 10), stitch: C.ivory, len: 240 },
    { d: 2, fill: C.brown, path: box(-60, 780, W + 120, 600, 0), stitch: C.sand },
    { d: 2, fill: C.rust, path: box(196, 700, 300, 96, 14), stitch: C.ivory, len: 760 },
    { d: 3, fill: C.ink, path: pot(346, 706, 1.6), stitch: C.rose, len: 880 },
    { d: 3, fill: C.cream, path: poly(560, 780, 542, 700, 640, 700, 622, 780), stitch: C.terracotta, len: 330 },
    { d: 3, fill: C.mustard, path: oval(120, 762, 44, 30, -0.3), stitch: C.rust, len: 230 }, { d: 3, fill: C.mustard, path: oval(66, 772, 38, 27, 0.3), stitch: C.rust, len: 200 },
  ], live: (c, t) => { steam(c, 346, 545, t); steam(c, 592, 690, t + 1.3); glow(c, 346, 770, 150, "#F2B552", 0.35 + 0.08 * Math.sin(t * 6)); } },

  tree: { sky: "#E9D8B4", patches: [
    { d: 0, fill: C.rose, path: disc(180, 290, 78), stitch: C.cream, len: 480 },
    { d: 1, fill: "#A9A972", path: hill(700, 620, 680), stitch: C.cream },
    { d: 2, fill: C.bark, path: (c) => { c.moveTo(330, 860); c.quadraticCurveTo(358, 720, 346, 622); c.lineTo(414, 622); c.quadraticCurveTo(402, 720, 450, 860); c.closePath(); }, stitch: C.sand, len: 760 },
    { d: 2, fill: C.moss, path: (c) => { c.moveTo(210, 590); c.bezierCurveTo(90, 590, 80, 430, 190, 410); c.bezierCurveTo(180, 270, 310, 200, 400, 240); c.bezierCurveTo(500, 190, 620, 290, 580, 400); c.bezierCurveTo(700, 430, 670, 600, 550, 592); c.bezierCurveTo(480, 640, 280, 640, 210, 590); c.closePath(); }, stitch: C.sand, len: 1560 },
    ...[[300, 300, 0.3], [470, 300, 2.6], [390, 350, 1.2], [175, 500, 0.2], [430, 400, -0.4], [330, 420, 2.9], [600, 480, 2.2], [390, 470, 0.9], [270, 370, 2.2]].map(([x, y, a]) => ({ d: 2 as const, fill: C.leaf, path: leaf(x, y, 1.15, a), stitch: C.ivory, len: 130 })),
    ...[[265, 555], [345, 520], [445, 555], [540, 570], [515, 430], [210, 445]].map(([x, y]) => ({ d: 2 as const, fill: C.mustard, path: oval(x, y, 22, 30, 0.25), stitch: C.rust, len: 155 })),
    { d: 3, fill: C.brown, path: hill(840, 800, 830), stitch: C.sand },
    { d: 3, fill: C.mustard, path: oval(560, 838, 30, 22, 0.2), stitch: C.rust, len: 155 },
  ], live: (c, t) => {
    for (let i = 0; i < 7; i++) { const k = (t * 0.06 + rnd(i)) % 1; c.save(); c.globalAlpha = Math.min(1, 5 * k * (1 - k)); c.fillStyle = i % 2 ? C.leaf : C.mustard; c.beginPath(); leaf(170 + rnd(i + 9) * 420 + 28 * Math.sin(t + i), 480 + k * 380, 0.55, t * 0.8 + i)(c); c.fill(); c.restore(); }
  } },

  rain: { sky: "#7F929B", patches: [
    { d: 0, fill: C.dusk, path: cloud(200, 300, 1.7), stitch: C.mist, len: 900 }, { d: 0, fill: C.indigo, path: cloud(520, 260, 1.8), stitch: C.mist, len: 960 },
    { d: 1, fill: "#5F7468", path: hill(720, 640, 700), stitch: C.mist },
    { d: 2, fill: C.terracotta, path: (c) => { c.moveTo(170, 640); c.bezierCurveTo(180, 410, 540, 410, 550, 640); c.quadraticCurveTo(503, 600, 455, 640); c.quadraticCurveTo(408, 600, 360, 640); c.quadraticCurveTo(312, 600, 265, 640); c.quadraticCurveTo(217, 600, 170, 640); c.closePath(); }, stitch: C.ivory, len: 1150 },
    { d: 2, fill: C.bark, path: box(355, 612, 10, 224, 5) }, { d: 2, fill: C.bark, path: box(357, 440, 6, 34, 3) },
    { d: 3, fill: C.moss, path: hill(850, 810, 860), stitch: C.mist },
    { d: 3, fill: C.dusk, path: oval(360, 880, 190, 20), stitch: C.mist, len: 660 },
  ], live: (c, t) => {
    c.save(); c.strokeStyle = C.cream; c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 80; i++) { const y = ((rnd(i) + t * (0.75 + rnd(i + 5) * 0.35)) % 1) * 960 - 20, x = rnd(i + 50) * 760 - y * 0.08; if (y > 470 && x > 190 && x < 530 && y < 850) continue; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 3, y + 24); c.stroke(); }
    c.restore();
  } },

  road: { sky: "#EFD3AF", patches: [
    { d: 0, fill: C.terracotta, path: disc(370, 480, 110), stitch: C.cream, len: 650 },
    { d: 1, fill: C.dusk, path: poly(-60, 640, 120, 440, 260, 580, 420, 420, 600, 590, 700, 500, 800, 640, 800, 900, -60, 900), stitch: C.ivory, len: 1250 },
    { d: 2, fill: C.leaf, path: hill(660, 600, 650), stitch: C.sand },
    { d: 2, fill: C.sand, path: (c) => { c.moveTo(352, 632); c.bezierCurveTo(520, 700, 180, 740, 140, 960); c.lineTo(620, 960); c.bezierCurveTo(480, 780, 560, 700, 376, 632); c.closePath(); }, stitch: C.brown, len: 1300 },
    ...[[110, 640, 1], [620, 650, 1.1], [540, 625, 0.6]].flatMap(([x, y, s]) => [{ d: 3 as const, fill: C.bark, path: box(x - 7 * s, y, 14 * s, 110 * s, 3) }, { d: 3 as const, fill: C.moss, path: oval(x, y - 40 * s, 52 * s, 84 * s), stitch: C.sand, len: 430 * s }]),
  ], live: (c, t) => {
    birds(c, t, 200, 340, C.bark);
    // A bicycle, ridden slowly out of the frame.
    const x = 300 + t * 4, y = 842; c.save(); c.strokeStyle = C.ink; c.lineWidth = 6; c.lineCap = "round"; c.lineJoin = "round";
    for (const cx of [x, x + 112]) { c.beginPath(); c.arc(cx, y, 34, 0, 7); c.stroke(); c.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = t * 1.6 + (i * Math.PI) / 4; c.beginPath(); c.moveTo(cx - 32 * Math.cos(a), y - 32 * Math.sin(a)); c.lineTo(cx + 32 * Math.cos(a), y + 32 * Math.sin(a)); c.stroke(); } c.lineWidth = 6; }
    c.strokeStyle = C.rust; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34, y - 52); c.lineTo(x + 92, y - 52); c.lineTo(x + 50, y); c.closePath(); c.moveTo(x + 50, y); c.lineTo(x + 28, y - 66); c.moveTo(x + 112, y); c.lineTo(x + 88, y - 74); c.stroke();
    c.strokeStyle = C.ink; c.beginPath(); c.moveTo(x + 14, y - 68); c.lineTo(x + 42, y - 68); c.moveTo(x + 88, y - 74); c.lineTo(x + 72, y - 82); c.stroke(); c.restore();
  } },

  train: { sky: "#C9CDBF", patches: [
    { d: 0, fill: C.cream, path: cloud(180, 300, 1.2), stitch: C.dusk, len: 640 }, { d: 0, fill: C.cream, path: cloud(560, 370, 0.9), stitch: C.dusk, len: 480 },
    { d: 1, fill: C.leaf, path: hill(600, 480, 580), stitch: C.ivory }, { d: 1, fill: C.mustard, path: hill(690, 650, 700), stitch: C.rust },
    { d: 2, fill: C.bark, path: box(-60, 806, W + 120, 12, 0) }, { d: 3, fill: C.brown, path: hill(850, 840, 850), stitch: C.sand },
  ], live: (c, t) => {
    const x0 = 40 - ((t * 26) % 330);
    for (let k = -1; k < 3; k++) {
      const x = x0 + k * 330;
      c.fillStyle = "rgba(43,39,36,.25)"; c.beginPath(); c.roundRect(x + 4, 612, 312, 178, 14); c.fill();
      c.fillStyle = C.indigo; c.beginPath(); c.roundRect(x, 606, 312, 178, 14); c.fill();
      c.fillStyle = C.mustard; c.fillRect(x, 722, 312, 16);
      for (let i = 0; i < 4; i++) { c.fillStyle = C.cream; c.beginPath(); c.roundRect(x + 24 + i * 70, 636, 50, 62, 6); c.fill(); }
      c.save(); c.strokeStyle = C.mist; c.lineWidth = 3; c.setLineDash([12, 8]); c.beginPath(); c.roundRect(x + 9, 615, 294, 160, 8); c.stroke(); c.restore();
      for (const w of [58, 112, 214, 268]) { c.fillStyle = C.ink; c.beginPath(); c.arc(x + w, 790, 20, 0, 7); c.fill(); c.fillStyle = C.dusk; c.beginPath(); c.arc(x + w, 790, 7, 0, 7); c.fill(); }
      c.fillStyle = C.ink; c.fillRect(x + 310, 758, 22, 8);
    }
  } },

  sea: { sky: "#F0D2B2", patches: [
    { d: 0, fill: C.terracotta, path: disc(370, 510, 118), stitch: C.cream, len: 700 },
    { d: 1, fill: C.indigo, path: box(-60, 560, W + 120, 800, 0) },
    { d: 3, fill: C.sand, path: hill(870, 820, 880), stitch: C.brown },
    { d: 3, fill: C.rose, path: disc(120, 876, 22), stitch: C.cream, len: 120 },
  ], live: (c, t) => {
    const x = 330 + t * 3, y = 640 + 6 * Math.sin(t * 1.1);
    c.fillStyle = C.cream; c.beginPath(); c.moveTo(x + 4, y - 176); c.quadraticCurveTo(x + 120, y - 90, x + 104, y - 26); c.lineTo(x + 4, y - 26); c.closePath(); c.fill();
    c.fillStyle = C.bark; c.fillRect(x - 6, y - 190, 8, 180); c.beginPath(); c.moveTo(x - 120, y - 22); c.quadraticCurveTo(x, y + 6, x + 140, y - 30); c.quadraticCurveTo(x + 90, y + 44, x, y + 44); c.quadraticCurveTo(x - 80, y + 44, x - 120, y - 22); c.fill();
    c.save(); c.strokeStyle = C.mist; c.lineWidth = 4; c.setLineDash([18, 11]);
    for (let r = 0; r < 7; r++) { c.beginPath(); for (let i = -40; i <= W + 40; i += 14) { const yy = 660 + r * 34 + (6 + r) * Math.sin(i / 62 + t * (0.9 + r * 0.05) + r * 1.3); if (i < -30) c.moveTo(i, yy); else c.lineTo(i, yy); } c.globalAlpha = 0.45 + r * 0.07; c.lineDashOffset = -t * 9 * (r % 2 ? 1 : -1); if (r === 6) c.strokeStyle = C.cream; c.stroke(); }
    c.restore(); birds(c, t, 140, 330, C.brown);
  } },

  night: { sky: C.night, patches: [
    { d: 0, fill: C.cream, path: disc(520, 300, 84), stitch: C.mustard, len: 500 },
    { d: 1, fill: "#34435A", path: hill(690, 580, 660), stitch: C.dusk },
    { d: 2, fill: C.deep, path: poly(-60, 720, 90, 720, 90, 650, 200, 650, 200, 735, 330, 735, 330, 680, 420, 680, 420, 740, 580, 740, 580, 640, 690, 640, 690, 720, 800, 720, 800, 960, -60, 960), stitch: C.dusk, len: 1500 },
    ...[[112, 676], [156, 676], [352, 704], [606, 668], [648, 668]].map(([x, y]) => ({ d: 2 as const, fill: C.mustard, path: box(x, y, 24, 28, 3) })),
    { d: 3, fill: "#3B2E2C", path: hill(850, 830, 850), stitch: C.brown },
    { d: 3, fill: C.terracotta, path: box(210, 806, 300, 34, 10), stitch: C.ivory, len: 640 }, { d: 3, fill: C.cream, path: box(222, 780, 82, 32, 14), stitch: C.rose, len: 210 },
    { d: 3, fill: C.bark, path: box(204, 806, 13, 88, 4) }, { d: 3, fill: C.bark, path: box(503, 806, 13, 88, 4) },
  ], live: (c, t) => {
    glow(c, 520, 300, 230, "#FBF5EA", 0.2); c.save(); c.strokeStyle = C.cream; c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 34; i++) { const x = rnd(i) * W, y = 60 + rnd(i + 40) * 470; if (Math.hypot(x - 520, y - 300) < 115) continue; const s = 5 + rnd(i + 80) * 5; c.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.6 + i * 2); c.beginPath(); c.moveTo(x - s, y); c.lineTo(x + s, y); c.moveTo(x, y - s); c.lineTo(x, y + s); c.stroke(); }
    c.restore();
  } },

  festival: { sky: "#6E2F2C", patches: [
    { d: 0, fill: C.rust, path: box(90, 250, 540, 700, 270), stitch: C.mustard, len: 1900 }, { d: 0, fill: "#4A2023", path: box(140, 310, 440, 700, 220), stitch: C.rose, len: 1700 },
    ...many(15, (i) => ({ d: 1 as const, fill: i % 2 ? C.mustard : C.terracotta, path: disc(20 + i * 49, 150 + 74 * Math.sin((i / 14) * Math.PI), 28), stitch: C.cream, len: 160 })),
    { d: 2, fill: C.bark, path: box(-60, 810, W + 120, 600, 0), stitch: C.mustard },
    ...[[140, 830, 0.85], [360, 800, 1.25], [580, 830, 0.85]].map(([x, y, s]) => ({ d: 3 as const, fill: C.terracotta, path: (c: Ctx) => { c.moveTo(x - 76 * s, y - 30 * s); c.quadraticCurveTo(x, y - 8 * s, x + 76 * s, y - 30 * s); c.quadraticCurveTo(x + 50 * s, y + 34 * s, x, y + 34 * s); c.quadraticCurveTo(x - 50 * s, y + 34 * s, x - 76 * s, y - 30 * s); c.closePath(); }, stitch: C.cream, len: 390 * s })),
  ], live: (c, t) => { flame(c, 140, 806, 1.25, t, 1); flame(c, 360, 766, 1.9, t, 4); flame(c, 580, 806, 1.25, t, 8); } },

  field: { sky: "#EDD9AE", patches: [
    { d: 0, fill: C.mustard, path: disc(200, 340, 96), stitch: C.cream, len: 580 },
    { d: 1, fill: C.dusk, path: hill(580, 500, 600), stitch: C.ivory }, { d: 1, fill: C.leaf, path: hill(650, 600, 640), stitch: C.ivory },
    { d: 2, fill: C.cream, path: box(470, 556, 120, 88, 3), stitch: C.brown, len: 390 }, { d: 2, fill: C.brown, path: poly(446, 568, 530, 494, 614, 568), stitch: C.sand, len: 390 },
    { d: 2, fill: "#A2A55C", path: hill(710, 680, 700), stitch: C.moss }, { d: 3, fill: C.moss, path: hill(800, 770, 800), stitch: C.mustard },
  ], live: (c, t) => {
    birds(c, t, 330, 330, C.brown); c.save(); c.lineCap = "round"; c.lineWidth = 4;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 24; i++) { const x = i * 32 + (r % 2) * 16, y = 760 + r * 42, s = 7 * Math.sin(t * 1.4 + x / 90 + r); c.strokeStyle = r % 2 ? C.mustard : C.sand; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - 18, x + s, y - 34); c.stroke(); }
    c.restore();
  } },

  school: { sky: "#C8D0C4", patches: [
    { d: 0, fill: C.cream, path: cloud(160, 280, 1.1), stitch: C.dusk, len: 590 },
    { d: 1, fill: C.leaf, path: hill(660, 580, 640), stitch: C.ivory },
    { d: 2, fill: C.mustard, path: box(80, 540, 560, 260, 4), stitch: C.rust, len: 1580 }, { d: 2, fill: C.rust, path: poly(56, 552, 100, 476, 620, 476, 664, 552), stitch: C.ivory, len: 1300 },
    { d: 2, fill: C.cream, path: poly(280, 480, 360, 400, 440, 480), stitch: C.rust, len: 380 }, { d: 2, fill: C.indigo, path: box(318, 630, 84, 170, 6), stitch: C.ivory, len: 480 },
    ...[120, 212, 440, 532].map((x) => ({ d: 2 as const, fill: C.cream, path: box(x, 610, 66, 82, 4), stitch: C.indigo, len: 290 })),
    { d: 3, fill: C.brown, path: hill(806, 786, 806), stitch: C.sand },
    { d: 3, fill: C.terracotta, path: box(520, 806, 130, 100, 20), stitch: C.ivory, len: 420 }, { d: 3, fill: C.rust, path: box(520, 806, 130, 46, 18), stitch: C.ivory, len: 320 },
  ], live: (c, t) => { birds(c, t, 440, 300, C.indigo); const a = 0.35 * Math.sin(t * 2.4); c.save(); c.translate(360, 440); c.rotate(a); c.fillStyle = C.bark; c.beginPath(); c.moveTo(-14, 26); c.quadraticCurveTo(-10, 2, 0, 0); c.quadraticCurveTo(10, 2, 14, 26); c.closePath(); c.fill(); c.restore(); } },

  market: { sky: "#E7C79C", patches: [
    { d: 0, fill: C.rose, path: poly(-60, 420, 140, 420, 140, 360, 300, 360, 300, 440, 480, 440, 480, 340, 640, 340, 640, 420, 800, 420, 800, 900, -60, 900), stitch: C.cream, len: 1700 },
    ...[[30, C.indigo], [380, C.leaf]].flatMap(([x0, col]) => { const x = x0 as number; return [
      { d: 2 as const, fill: C.bark, path: box(x + 14, 560, 12, 270, 2) }, { d: 2 as const, fill: C.bark, path: box(x + 284, 560, 12, 270, 2) },
      { d: 2 as const, fill: C.brown, path: box(x, 730, 310, 110, 6), stitch: C.sand, len: 820 },
      ...many(5, (i) => ({ d: 2 as const, fill: i % 2 ? C.cream : (col as string), path: (c: Ctx) => { const a = x + i * 62; c.moveTo(a + 8, 500); c.lineTo(a + 54, 500); c.lineTo(a + 62, 590); c.arc(a + 31, 590, 31, 0, Math.PI); c.closePath(); }, stitch: i % 2 ? C.brown : C.ivory, len: 320 })) ]; }),
    ...many(12, (i) => ({ d: 3 as const, fill: [C.terracotta, C.mustard, C.leaf][Math.floor(i / 4) % 3], path: disc(66 + (i % 6) * 46 + (i > 5 ? 350 : 0), 716 - (i % 2) * 12, 24), stitch: C.cream, len: 130 })),
    { d: 3, fill: C.bark, path: hill(840, 826, 840), stitch: C.sand },
  ], live: (c, t) => { for (const [x, s] of [[185, 1], [535, 5]]) { const a = 0.08 * Math.sin(t * 1.3 + s); c.save(); c.translate(x, 590); c.rotate(a); c.strokeStyle = C.ink; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 44); c.stroke(); glow(c, 0, 58, 90, "#F2B552", 0.5); c.fillStyle = C.mustard; c.beginPath(); c.arc(0, 58, 15, 0, 7); c.fill(); c.restore(); } } },

  letter: { sky: "#CBB08C", patches: [
    { d: 0, fill: C.cream, path: box(70, 210, 250, 330, 6), stitch: C.terracotta, len: 1100 }, { d: 0, fill: C.dusk, path: box(98, 240, 194, 210, 3), stitch: C.ivory, len: 760 },
    { d: 0, fill: C.moss, path: poly(98, 450, 98, 400, 160, 340, 215, 400, 250, 365, 292, 410, 292, 450) }, { d: 0, fill: C.mustard, path: disc(248, 290, 22) },
    { d: 1, fill: C.brown, path: box(-60, 690, W + 120, 700, 0), stitch: C.sand },
    { d: 2, fill: C.cream, path: poly(200, 620, 520, 590, 560, 850, 230, 890), stitch: C.rose, len: 1160 },
    { d: 3, fill: C.terracotta, path: box(560, 690, 96, 90, 18), stitch: C.cream, len: 330 }, { d: 3, fill: C.rust, path: oval(608, 692, 48, 12) },
    { d: 3, fill: C.indigo, path: poly(40, 760, 180, 735, 196, 800, 56, 826), stitch: C.ivory, len: 400 }, { d: 3, fill: C.mustard, path: poly(52, 726, 176, 706, 186, 742, 60, 764), stitch: C.rust, len: 330 },
  ], live: (c, t) => {
    steam(c, 608, 680, t); c.save(); c.strokeStyle = C.brown; c.lineWidth = 4; c.lineCap = "round"; c.setLineDash([26, 9, 14, 9]);
    for (let i = 0; i < 7; i++) { const w = Math.min(1, Math.max(0, t * 0.5 - i * 0.6)); if (!w) break; const x = 236 + i * 4, y = 652 + i * 30; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (i === 6 ? 130 : 262) * w, y - 25 * w * (i === 6 ? 0.5 : 1)); c.stroke(); }
    c.restore();
  } },
};

const BLEED = 40;

/** Draws one scene. Cloth layers are cached; only the stitches and small movements are drawn each frame. */
export class SceneArt {
  private layers: (Surface | null)[];
  constructor(readonly name: SceneName, private make: MakeSurface) {
    const art = SCENE_ART[name];
    this.layers = [0, 1, 2, 3].map((d) => {
      const patches = art.patches.filter((p) => p.d === d);
      if (d > 0 && !patches.length) return null;
      const s = make(W + BLEED * 2, H + BLEED * 2);
      const c = s.getContext("2d")!;
      c.translate(BLEED, BLEED);
      if (d === 0) { c.fillStyle = art.sky; c.fillRect(-BLEED, -BLEED, s.width, s.height); }
      for (const p of patches) {
        c.save(); c.translate(3, 6); c.fillStyle = "rgba(43,39,36,.2)"; c.beginPath(); p.path(c); c.fill(); c.restore();
        c.fillStyle = p.fill; c.beginPath(); p.path(c); c.fill();
      }
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = c.createPattern(weave(make) as never, "repeat")!;
      c.fillRect(-BLEED, -BLEED, s.width, s.height);
      c.globalCompositeOperation = "source-over";
      return s;
    });
  }

  private stitch(c: Ctx, d: number, sewn: number) {
    const { patches } = SCENE_ART[this.name];
    c.save(); c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = 7; c.globalAlpha = 0.9;
    patches.forEach((p, i) => {
      if (p.d !== d || !p.stitch) return;
      const k = Math.max(0, Math.min(1, sewn * 1.6 - (i / patches.length) * 0.6));
      if (!k) return;
      // Clipping to the patch keeps the stitches just inside its edge.
      c.save(); c.beginPath(); p.path(c); c.clip();
      const n = Math.ceil(((p.len ?? 900) * k) / 19);
      c.setLineDash(k >= 1 ? [11, 8] : [...Array(n)].flatMap(() => [11, 8]).concat([0, 9999]));
      c.strokeStyle = p.stitch; c.beginPath(); p.path(c); c.stroke(); c.restore();
    });
    c.restore();
  }

  private flat?: Surface;

  /** `t` is seconds since the scene began; stitches sew themselves in over the first few. */
  draw(c: Ctx, t: number, sewn = Math.min(1, t / 4.5)) {
    if (sewn >= 1 && !this.flat) {
      // Sewing is done, so flatten everything into one picture. It is far quicker to draw.
      this.flat = this.make(W + BLEED * 2, H + BLEED * 2);
      const f = this.flat.getContext("2d")!;
      f.translate(BLEED, BLEED);
      this.layers.forEach((layer, d) => { if (layer) f.drawImage(layer as never, -BLEED, -BLEED); this.stitch(f, d, 1); });
      this.layers = [];
    }
    c.save();
    // A slow push in, towards the middle of the picture.
    const zoom = 1 + 0.06 * Math.min(1, t / 30);
    c.translate(W / 2, 600); c.scale(zoom, zoom); c.translate(-W / 2, -600);
    if (this.flat) c.drawImage(this.flat as never, -BLEED, -BLEED);
    else this.layers.forEach((layer, d) => { if (layer) c.drawImage(layer as never, -BLEED, -BLEED); this.stitch(c, d, sewn); });
    SCENE_ART[this.name].live?.(c, t);
    c.restore();
  }
}

let cached: { make: MakeSurface; tile: Surface } | undefined;
/** A small tile of woven threads, laid over every cloth. */
export function weave(make: MakeSurface): Surface {
  if (cached?.make === make) return cached.tile;
  const s = make(96, 96); const c = s.getContext("2d")!;
  for (let i = 0; i < 48; i++) {
    c.fillStyle = `rgba(255,250,240,${0.03 + rnd(i) * 0.09})`; c.fillRect(0, i * 2, 96, 1);
    c.fillStyle = `rgba(43,30,20,${0.02 + rnd(i + 99) * 0.07})`; c.fillRect(i * 2, 0, 1, 96);
  }
  cached = { make, tile: s };
  return s;
}
