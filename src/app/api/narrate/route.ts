import { fail, limit, UserError } from "@/lib/server";
import { narrate } from "@/lib/narration";
import { progressStream } from "@/lib/stream";
import * as valid from "@/lib/validate";

export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    limit(req, "narrate", 25);
    const body = await req.json().catch(() => null);
    const story = valid.story(body?.story);
    const voice = valid.language(story.language).voices.find((v) => v.id === body.speaker);
    if (!voice) throw new UserError("That voice can't read this language. Please pick another.");
    return progressStream(req, "narration", async (send) => {
      const narration = await narrate(story, voice.id, (done, total) => send({ done, total }));
      send({ narration });
    });
  } catch (e) { return fail(e, "narration"); }
}
