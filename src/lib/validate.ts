import { LAYOUTS, MOODS, type CoverDesign } from "./cover";
import { languageOf } from "./languages";
import { MOTIFS } from "./motifs";
import { UserError } from "./server";
import { styleOf } from "./styles";
import { LIMITS, SCENES, type Story, type Timeline } from "./types";

export function language(code: unknown) {
  const l = typeof code === "string" ? languageOf(code) : undefined;
  if (!l) throw new UserError("Please choose one of the listed languages.");
  return l;
}
export function style(id: unknown) {
  const s = styleOf(id);
  if (!s) throw new UserError("Please choose one of the storytelling styles.");
  return s.id;
}
export function story(x: any): Story {
  const title = typeof x?.title === "string" ? x.title.trim() : "", body = typeof x?.body === "string" ? x.body.trim() : "";
  if (!title || !body) throw new UserError("The story needs a title and some text.");
  if (title.length > LIMITS.titleMax) throw new UserError("That title is too long.");
  if (body.length > LIMITS.storyMax) throw new UserError("That story is too long to narrate. Try trimming it to about 250 words.");
  const style = styleOf(x.style)?.id;
  return { language: language(x.language).code, ...(style && { style }), title, body };
}
const num = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;
export function timeline(x: any): Timeline {
  const ok = num(x?.duration) && x.duration > 0 && x.duration <= 420 && Array.isArray(x.captions) && x.captions.length <= 200 && Array.isArray(x.scenes) && x.scenes.length > 0 && x.scenes.length <= 60
    && x.captions.every((c: any) => typeof c?.text === "string" && c.text.length <= 300 && num(c.start) && num(c.end))
    && x.scenes.every((s: any) => SCENES.includes(s?.scene) && num(s.start) && num(s.end));
  if (!ok) throw new UserError("The narration timings are missing. Please make the narration again.");
  return { duration: x.duration, captions: x.captions, scenes: x.scenes };
}
export function cover(x: any): CoverDesign {
  const ok = Object.hasOwn(MOTIFS, x?.main) && Object.hasOwn(MOODS, x.mood) && LAYOUTS.includes(x.layout) && Array.isArray(x.beside) && x.beside.length <= 2 && x.beside.every((b: any) => Object.hasOwn(MOTIFS, b));
  if (!ok) throw new UserError("That cover can't be changed. Please make a new one.");
  return { main: x.main, beside: x.beside, mood: x.mood, layout: x.layout };
}
