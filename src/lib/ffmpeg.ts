import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { existsSync } from "node:fs";

export function ffmpegPath(): string {
  if (process.env.FFMPEG_PATH) return process.env.FFMPEG_PATH;
  const bundled = path.join(/*turbopackIgnore: true*/ process.cwd(), "node_modules/@ffmpeg-installer/linux-x64/ffmpeg");
  if (existsSync(/*turbopackIgnore: true*/ bundled)) return bundled;
  return createRequire(path.join(/*turbopackIgnore: true*/ process.cwd(), "package.json"))("@ffmpeg-installer/ffmpeg").path;
}

/** Pipes `input` through ffmpeg and returns what it writes to stdout. */
export function ffmpegPipe(args: string[], input: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const p = spawn(/*turbopackIgnore: true*/ ffmpegPath(), ["-hide_banner", "-loglevel", "error", ...args]);
    const out: Buffer[] = [];
    let err = "";
    p.stdout.on("data", (d) => out.push(d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", reject);
    p.stdin.on("error", () => {});
    p.on("close", (code) => (code === 0 ? resolve(Buffer.concat(out)) : reject(new Error(`ffmpeg ${code}: ${err.slice(-600)}`))));
    p.stdin.end(input);
  });
}
