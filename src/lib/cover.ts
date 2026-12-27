// Composes a story's cover from a design: which objects, in what cloth, arranged how. The same design always draws the same cover.
import { wrapEvenly } from "./film";
import { MOTIFS, type MotifName, type Piece } from "./motifs";
import { box, C, disc, weave, type Ctx, type MakeSurface } from "./scenes";

export const COVER_W = 1200;
export const COVER_H = 1500;

/** Cloth colours by feeling: the ground, its deeper shade, the title and the thread. */
export const MOODS = {
  warm: { base: "#EBCFA6", deep: "#B9573A", ink: C.ink, thread: C.rust },
  tender: { base: "#E3BBA9", deep: "#93402B", ink: "#3A211B", thread: C.rust },
  bright: { base: "#E2B25C", deep: "#93402B", ink: C.ink, thread: C.rust },
  calm: { base: "#C3CDC0", deep: "#505C3C", ink: C.ink, thread: "#505C3C" },
  wistful: { base: "#6F8290", deep: "#2E3D4C", ink: C.cream, thread: C.cream },
  quiet: { base: "#2B3547", deep: "#1C2230", ink: C.cream, thread: C.mustard },
  festive: { base: "#7A332E", deep: "#4A2023", ink: C.cream, thread: C.mustard },
} as const;
export type Mood = keyof typeof MOODS;
export const LAYOUTS = ["window", "ground", "ripple"] as const;
export type Layout = (typeof LAYOUTS)[number];
export type CoverDesign = { main: MotifName; beside: MotifName[]; mood: Mood; layout: Layout };

/** Sews one object on: a cream backing, then its pieces, each with a running stitch. */
function sew(c: Ctx, make: MakeSurface, name: MotifName, x: number, y: number, scale: number, turn = 0) {
  const size = Math.ceil(540 * scale), s = make(size, size), g = s.getContext("2d")!;
  const pieces: Piece[] = MOTIFS[name];
  const place = (k: Ctx) => { k.translate(size / 2, size / 2); k.scale(scale, scale); k.lineCap = "round"; k.lineJoin = "round"; };
  g.save(); place(g);
  g.fillStyle = g.strokeStyle = C.cream;
  for (const p of pieces) { g.beginPath(); p.path(g); if (p.fill) g.fill(); g.lineWidth = (p.w ?? 0) + 34; g.stroke(); }
  for (const p of pieces) {
    g.beginPath(); p.path(g);
    if (p.fill) {
      g.save(); g.shadowColor = "rgba(43,39,36,.3)"; g.shadowBlur = 5 * scale; g.shadowOffsetY = 4 * scale; g.fillStyle = p.fill; g.fill(); g.restore();
      if (p.stitch) { g.save(); g.beginPath(); p.path(g); g.clip(); g.strokeStyle = p.stitch; g.globalAlpha = 0.9; g.lineWidth = 8; g.setLineDash([11, 9]); g.beginPath(); p.path(g); g.stroke(); g.restore(); }
    } else { g.strokeStyle = p.line!; g.lineWidth = p.w!; g.stroke(); }
  }
  g.restore();
  g.globalCompositeOperation = "source-atop"; g.fillStyle = g.createPattern(weave(make) as never, "repeat")!; g.fillRect(0, 0, size, size);
  c.save(); c.translate(x, y); c.rotate(turn); c.shadowColor = "rgba(43,39,36,.38)"; c.shadowBlur = 16; c.shadowOffsetY = 9;
  c.drawImage(s as never, -size / 2, -size / 2); c.restore();
}

export function drawCover(c: Ctx, make: MakeSurface, design: CoverDesign, title: string, font: string) {
  const W = COVER_W, H = COVER_H, m = MOODS[design.mood];
  const weaveOver = () => { c.fillStyle = c.createPattern(weave(make) as never, "repeat")!; c.fillRect(0, 0, W, H); };
  c.save(); c.lineCap = "round"; c.lineJoin = "round";
  c.fillStyle = m.base; c.fillRect(0, 0, W, H);

  // The title, as large as its script and length allow.
  const face = (px: number) => `${px}px "${font}", "Tiro Devanagari Hindi", serif`;
  let px = 156, lines: string[] = [];
  for (; px > 44; px -= 4) {
    c.font = face(px); lines = wrapEvenly(c, title, 960);
    if (lines.length <= (px > 84 ? 2 : px > 62 ? 3 : 4) && lines.every((l) => c.measureText(l).width <= 960)) break;
  }
  const lead = px * 1.3, top = 150 + px * 0.86, foot = top + (lines.length - 1) * lead + px * 0.42;
  const cx = W / 2, cy = (foot + H - 90) / 2 + (design.layout === "ground" ? 10 : 0);
  const room = H - 90 - foot;

  if (design.layout === "ground") {
    c.fillStyle = m.deep; c.beginPath(); c.moveTo(-20, H - 330); c.bezierCurveTo(300, H - 420, 860, H - 400, W + 20, H - 300); c.lineTo(W + 20, H + 20); c.lineTo(-20, H + 20); c.fill();
  } else if (design.layout === "window") {
    c.fillStyle = m.deep; c.beginPath(); box(170, foot + 60, W - 340, H - 190 - foot, 430)(c); c.fill();
  }
  weaveOver();

  // Kantha's signature: rows of running stitch that ripple outwards from what matters.
  c.save(); c.lineWidth = 4; c.setLineDash([17, 13]);
  const rows = (from: number, to: number, color: string | CanvasGradient, a: number) => { c.strokeStyle = color; for (let r = from; r < to; r += 38) { c.globalAlpha = a; c.lineDashOffset = (r * 7) % 30; c.beginPath(); disc(cx, cy, r)(c); c.stroke(); } };
  if (design.layout === "ripple") { 
    // They fade out before they reach the title.
    const fade = c.createLinearGradient(0, foot + 20, 0, foot + 260); fade.addColorStop(0, `${m.thread}00`); fade.addColorStop(1, m.thread);
    rows(290, 1000, fade, 0.42);
  }
  if (design.layout === "window") { c.save(); c.beginPath(); box(170, foot + 60, W - 340, H - 190 - foot, 430)(c); c.clip(); rows(250, 900, C.cream, 0.26); c.restore(); c.strokeStyle = m.thread; c.globalAlpha = 0.9; c.lineWidth = 5; c.beginPath(); box(150, foot + 40, W - 300, H - 150 - foot, 450)(c); c.stroke(); }
  if (design.layout === "ground") for (let i = 0; i < 9; i++) { c.globalAlpha = 0.45 - i * 0.02; c.strokeStyle = C.cream; c.lineDashOffset = i * 11; c.beginPath(); c.moveTo(-20, H - 306 + i * 38); c.bezierCurveTo(300, H - 396 + i * 38, 860, H - 376 + i * 38, W + 20, H - 276 + i * 38); c.stroke(); }
  c.restore();

  // The things themselves.
  const [a, b] = design.beside;
  if (design.layout === "ground") {
    const base = H - 300, s = Math.min(1.85, (base - foot - 34) / 450);
    c.save(); c.globalAlpha = 0.95; c.fillStyle = m.ink === C.cream ? C.mustard : C.cream; c.beginPath(); disc(cx, base - 215 * s, 235 * s)(c); c.fill(); c.globalAlpha = 0.55; c.strokeStyle = m.deep; c.lineWidth = 5; c.setLineDash([15, 11]); c.beginPath(); disc(cx, base - 215 * s, 220 * s)(c); c.stroke(); c.restore();
    sew(c, make, design.main, cx, base - 160 * s, s);
    if (a) sew(c, make, a, 240, H - 235, 0.72, -0.07);
    if (b) sew(c, make, b, W - 240, H - 225, 0.72, 0.07);
  } else {
    const s = design.layout === "window" ? Math.min(1.5, (room - 230) / 440) : Math.min(1.75, (room - 200) / 440);
    sew(c, make, design.main, cx, cy - (a ? 34 : 0), s);
    if (a) sew(c, make, a, 215, H - 265, 0.66, -0.1);
    if (b) sew(c, make, b, W - 215, H - 265, 0.66, 0.1);
  }

  // Border, title and maker's mark.
  c.save(); c.strokeStyle = m.thread; c.lineWidth = 7; c.setLineDash([24, 16]); c.beginPath(); box(42, 42, W - 84, H - 84, 26)(c); c.stroke(); c.restore();
  c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = m.ink; c.font = face(px);
  lines.forEach((l, i) => c.fillText(l, cx, top + i * lead));
  c.font = '600 27px "Mukta", sans-serif'; c.fillStyle = design.layout === "ground" ? C.cream : m.ink; c.globalAlpha = 0.85;
  c.fillText("WEAVER", cx, H - 74);
  c.restore();
}
