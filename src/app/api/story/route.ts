import { fail, limit, UserError } from "@/lib/server";
import { retell, writeStory } from "@/lib/story";
import { LIMITS } from "@/lib/types";
import * as valid from "@/lib/validate";

export const maxDuration = 120;

/** Writes a story from `memory` in a `style`, or retells an existing `story` in another language. */
export async function POST(req: Request) {
  try {
    limit(req, "story", 40);
    const body = await req.json().catch(() => null);
    const language = valid.language(body?.language);
    if (body.story) return Response.json({ story: await retell(valid.story(body.story), language) });
    const memory = typeof body.memory === "string" ? body.memory.trim() : "";
    if (memory.length < LIMITS.memoryMin) throw new UserError("Tell us a little more. A sentence or two is enough.");
    if (memory.length > LIMITS.memoryMax) throw new UserError("That's a long memory. Try telling just one part of it.");
    return Response.json(await writeStory(memory, language, valid.style(body.style ?? "heartwarming")));
  } catch (e) { return fail(e, "story"); }
}
