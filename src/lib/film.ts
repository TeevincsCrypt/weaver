// Composes the film one frame at a time from the story, its narration timings and the stitched scenes.
import { C, H, SceneArt, W, weave, type Ctx, type MakeSurface } from "./scenes";
import type { SceneName, Timeline } from "./types";

export const FPS = 24;
export const INTRO = 3.4;
export const OUTRO = 4;
const FADE = 0.8;

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const k = clamp(x); return k * k * (3 - 2 * k); };

export function wrap(c: Ctx, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
/** Wraps to the same number of lines, but as evenly as possible. */
export function wrapEvenly(c: Ctx, text: string, max: number): string[] {
  let best = wrap(c, text, max);
  for (let w = max - 20; w > max * 0.4 && best.length > 1; w -= 20) {
    const next = wrap(c, text, w);
    if (next.length > best.length || next.some((l) => c.measureText(l).width > max)) break;
    best = next;
  }
  return best;
}

export class Film {
  readonly length: number;
  private art = new Map<SceneName, SceneArt>();
  constructor(private title: string, private font: string, private time: Timeline, private make: MakeSurface) {
    this.length = INTRO + time.duration + OUTRO;
  }
  get frames() { return Math.ceil(this.length * FPS); }

  private scene(name: SceneName) {
    let a = this.art.get(name);
    if (!a) {
      if (this.art.size > 2) this.art.delete(this.art.keys().next().value!);
      this.art.set(name, (a = new SceneArt(name, this.make)));
    }
    return a;
  }

  private face(px: number) { return `${px}px "${this.font}", "Tiro Devanagari Hindi", serif`; }

  /** Largest size at which the text fits the box. */
  private fit(c: Ctx, text: string, width: number, maxLines: number, from: number, to: number) {
    for (let px = from; ; px -= 2) {
      c.font = this.face(px);
      const lines = wrapEvenly(c, text, width);
      if (px <= to || (lines.length <= maxLines && lines.every((l) => c.measureText(l).width <= width))) return { px, lines };
    }
  }

  private card(c: Ctx, t: number, closing: boolean) {
    c.fillStyle = C.ivory; c.fillRect(0, 0, W, H);
    c.fillStyle = c.createPattern(weave(this.make) as never, "repeat")!; c.fillRect(0, 0, W, H);
    const sew = clamp(t / 2.2);
    c.save(); c.lineCap = "round"; c.lineWidth = 5; c.strokeStyle = C.terracotta;
    const dashes = (len: number) => c.setLineDash([...Array(Math.ceil((len * sew) / 30))].flatMap(() => [18, 12]).concat([0, 9999]));
    if (sew > 0) { dashes(3780); c.beginPath(); c.roundRect(44, 44, W - 88, H - 88, 20); c.stroke();
      c.strokeStyle = C.mustard; c.lineWidth = 3; dashes(3620); c.beginPath(); c.roundRect(62, 62, W - 124, H - 124, 12); c.stroke(); }
    c.restore();

    c.textAlign = "center"; c.textBaseline = "alphabetic";
    const { px, lines } = this.fit(c, this.title, 520, 4, closing ? 58 : 82, 34);
    const lead = px * 1.32;
    const top = (closing ? 520 : 640) - ((lines.length - 1) * lead) / 2;
    c.save(); c.globalAlpha = ease((t - 0.3) / 0.8); c.fillStyle = C.ink; c.font = this.face(px);
    lines.forEach((l, i) => c.fillText(l, W / 2, top + i * lead)); c.restore();

    // A thread drawn under the title, with its needle.
    const y = top + (lines.length - 1) * lead + px * 0.75, k = ease((t - 0.7) / 1.4), x = W / 2 - 130 + 260 * k;
    if (k > 0) {
      c.save(); c.strokeStyle = C.terracotta; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(W / 2 - 130, y);
      for (let i = W / 2 - 130; i <= x; i += 4) c.lineTo(i, y + 6 * Math.sin((i - W / 2) / 20)); c.stroke();
      const ny = y + 6 * Math.sin((x - W / 2) / 20); c.strokeStyle = C.brown; c.lineWidth = 5; c.beginPath(); c.moveTo(x, ny); c.lineTo(x + 46, ny - 8); c.stroke(); c.restore();
    }
    if (closing) {
      c.save(); c.globalAlpha = ease((t - 1) / 0.9); c.fillStyle = C.brown; c.font = `34px "Tiro Devanagari Hindi", serif`;
      c.fillText("Every memory deserves", W / 2, 850); c.fillText("to be heard.", W / 2, 896);
      c.fillStyle = C.terracotta; c.font = `600 30px "Mukta", sans-serif`; c.fillText("WEAVER", W / 2, 1110); c.restore();
    }
  }

  private laid?: { cue: object; px: number; lines: string[] };
  private caption(c: Ctx, t: number) {
    const cue = this.time.captions.find((x) => t >= x.start && t < x.end);
    if (!cue) return;
    if (this.laid?.cue !== cue) this.laid = { cue, ...this.fit(c, cue.text, 560, 3, 44, 30) };
    const { px, lines } = this.laid;
    const lead = px * 1.42, h = lines.length * lead + 62, y = 1052 - h / 2;
    const a = ease((t - cue.start) / 0.16);
    c.save();
    c.fillStyle = "rgba(43,39,36,.28)"; c.beginPath(); c.roundRect(44, y + 8, W - 88, h, 18); c.fill();
    c.fillStyle = C.cream; c.beginPath(); c.roundRect(40, y, W - 80, h, 18); c.fill();
    c.strokeStyle = C.terracotta; c.lineWidth = 3; c.lineCap = "round"; c.setLineDash([11, 8]); c.beginPath(); c.roundRect(51, y + 11, W - 102, h - 22, 11); c.stroke();
    c.globalAlpha = a; c.fillStyle = C.ink; c.font = this.face(px); c.textAlign = "center"; c.textBaseline = "middle";
    lines.forEach((l, i) => c.fillText(l, W / 2, y + 31 + lead * (i + 0.5) + px * 0.04));
    c.restore();
  }

  draw(c: Ctx, at: number) {
    c.save();
    const t = at - INTRO;
    const { scenes, duration } = this.time;
    if (t < 0) this.card(c, at, false);
    if (t >= -FADE && t < duration + FADE) {
      const now = Math.max(0, Math.min(duration - 0.001, t));
      const i = Math.max(0, scenes.findIndex((s) => now >= s.start && now < s.end));
      const s = scenes[i];
      if (t < 0) {
        c.globalAlpha = ease(1 + t / FADE); this.layer(c, s.scene, t + FADE);
      } else {
        const since = t - s.start;
        if (i > 0 && since < FADE) { this.scene(scenes[i - 1].scene).draw(c, t - scenes[i - 1].start + FADE); c.globalAlpha = ease(since / FADE); this.layer(c, s.scene, since + FADE); }
        else this.scene(s.scene).draw(c, since + FADE);
      }
      c.globalAlpha = 1;
      if (t >= 0 && t < duration) this.caption(c, t);
    }
    if (t >= duration) {
      const k = ease((t - duration) / FADE);
      if (k < 1) { this.buffer ??= this.make(W, H); const b = this.buffer.getContext("2d")!; b.globalAlpha = 1; this.card(b, t - duration, true); c.globalAlpha = k; c.drawImage(this.buffer as never, 0, 0); }
      else this.card(c, t - duration, true);
    }
    c.restore();
  }

  private buffer?: ReturnType<MakeSurface>;
  /** Draws a scene at the context's current opacity, as one flat picture. */
  private layer(c: Ctx, name: SceneName, t: number) {
    this.buffer ??= this.make(W, H);
    const b = this.buffer.getContext("2d")!;
    this.scene(name).draw(b, t);
    c.drawImage(this.buffer as never, 0, 0);
  }
}
