import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ffmpegPath } from "./ffmpeg";
import { Film, FPS, INTRO } from "./film";
import { H, W, type Ctx, type MakeSurface } from "./scenes";
import type { Timeline } from "./types";

const FONTS: [string, string][] = [
  ["TiroDevanagariHindi_400Regular", "Tiro Devanagari Hindi"], ["TiroBangla_400Regular", "Tiro Bangla"],
  ["TiroGurmukhi_400Regular", "Tiro Gurmukhi"], ["TiroKannada_400Regular", "Tiro Kannada"], ["TiroTamil_400Regular", "Tiro Tamil"],
  ["TiroTelugu_400Regular", "Tiro Telugu"], ["NotoSerifGujarati_400Regular", "Noto Serif Gujarati"],
  ["NotoSerifMalayalam_400Regular", "Noto Serif Malayalam"], ["NotoSerifOriya_400Regular", "Noto Serif Oriya"], ["Mukta_600SemiBold", "Mukta"],
];
let fontsReady = false;
function loadFonts() {
  if (fontsReady) return;
  for (const [file, family] of FONTS)
    if (!GlobalFonts.registerFromPath(path.join(process.cwd(), "assets/fonts", `${file}.ttf`), family)) throw new Error(`Font missing: ${file}`);
  fontsReady = true;
}

/** Renders the film to an MP4 inside a new temporary folder, which the caller removes. */
export async function renderFilm(o: { title: string; font: string; timeline: Timeline; audio: Buffer; signal: AbortSignal; onDir: (dir: string) => void; onProgress: (fraction: number) => void }): Promise<string> {
  loadFonts();
  const dir = await mkdtemp(path.join(tmpdir(), "weaver-"));
  o.onDir(dir);
  const sound = path.join(dir, "narration.mp3"), out = path.join(dir, "film.mp4");
  await writeFile(sound, o.audio);

  const film = new Film(o.title, o.font, o.timeline, createCanvas as unknown as MakeSurface);
  const canvas = createCanvas(W, H);
  const c = canvas.getContext("2d") as unknown as Ctx;
  const delay = Math.round(INTRO * 1000);
  const p = spawn(/*turbopackIgnore: true*/ ffmpegPath(), ["-hide_banner", "-loglevel", "error", "-y",
    "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", String(FPS), "-i", "pipe:0", "-i", sound,
    "-map", "0:v", "-map", "1:a", "-af", `adelay=${delay}|${delay},apad`, "-t", film.length.toFixed(3),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2",
    "-movflags", "+faststart", out], { stdio: ["pipe", "ignore", "pipe"] });
  let err = "";
  p.stderr.on("data", (d) => (err += d));
  p.stdin.on("error", () => {});
  const closed = new Promise<number | null>((res, rej) => { p.on("close", res); p.on("error", rej); });
  closed.catch(() => {});
  const stop = () => p.kill("SIGKILL");
  o.signal.addEventListener("abort", stop);
  try {
    for (let i = 0; i < film.frames; i++) {
      if (o.signal.aborted) throw new Error("cancelled");
      if (p.exitCode !== null) break;
      film.draw(c, i / FPS);
      // Copy the pixels: ffmpeg may still be reading this frame while the next is drawn.
      if (!p.stdin.write(Buffer.from(canvas.data()))) await Promise.race([once(p.stdin, "drain"), closed]);
      if (i % 12 === 0) { o.onProgress(i / film.frames); await new Promise((r) => setImmediate(r)); }
    }
    p.stdin.end();
    const code = await closed;
    if (code !== 0) throw new Error(`ffmpeg ${code}: ${err.slice(-600)}`);
    return out;
  } finally { o.signal.removeEventListener("abort", stop); if (p.exitCode === null) stop(); }
}
