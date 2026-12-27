import { designCover } from "@/lib/art";
import { fail, limit } from "@/lib/server";
import * as valid from "@/lib/validate";

export const maxDuration = 60;

/** Chooses what a story's cover shows. The browser draws it. */
export async function POST(req: Request) {
  try {
    limit(req, "cover", 60);
    const body = await req.json().catch(() => null);
    return Response.json({ design: await designCover(valid.story(body?.story), body?.avoid ? valid.cover(body.avoid) : undefined) });
  } catch (e) { return fail(e, "cover"); }
}
