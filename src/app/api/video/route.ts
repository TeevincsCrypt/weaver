import { createReadStream } from "node:fs";
import { rm, stat } from "node:fs/promises";
import { fail, limit, UserError } from "@/lib/server";
import { renderFilm } from "@/lib/render";
import { progressStream } from "@/lib/stream";
import * as valid from "@/lib/validate";

export const maxDuration = 300;

/** Streams JSON progress lines, then `{"size":n}` and exactly n bytes of MP4. */
export async function POST(req: Request) {
  try {
    limit(req, "video", 25);
    const body = await req.json().catch(() => null);
    const story = valid.story(body?.story);
    const timeline = valid.timeline(body.timeline);
    const audio = Buffer.from(typeof body.audio === "string" ? body.audio : "", "base64");
    if (audio.length < 2000) throw new UserError("The narration is missing. Please make it again.");
    const { font } = valid.language(story.language);
    return progressStream(req, "video", async (send, raw, signal) => {
      let dir: string | undefined;
      try {
        send({ progress: 0 });
        const file = await renderFilm({ title: story.title, font, timeline, audio, signal, onDir: (d) => (dir = d), onProgress: (progress) => send({ progress }) });
        const { size } = await stat(file);
        if (size < 10_000) throw new Error("The rendered film is empty");
        send({ size });
        for await (const chunk of createReadStream(file)) await raw(chunk);
      } finally { if (dir) await rm(dir, { recursive: true, force: true }); }
    });
  } catch (e) { return fail(e, "video"); }
}
