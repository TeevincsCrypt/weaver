import { fail, limit, sarvam, UserError, withRetry } from "@/lib/server";

export const maxDuration = 60;

/** Transcribes one piece of a recording: a WAV of 30 seconds or less. */
export async function POST(req: Request) {
  try {
    limit(req, "transcribe", 240);
    const form = await req.formData().catch(() => { throw new UserError("The recording didn't arrive. Check your connection and try again."); });
    const file = form.get("file");
    if (!(file instanceof File) || file.size < 1000) throw new UserError("That recording is empty. Please record it again.");
    if (file.size > 2_000_000) throw new UserError("That piece of audio is too long to transcribe.", 413);
    const data = Buffer.from(await file.arrayBuffer());
    const res = await withRetry(() => sarvam().speechToText.transcribe({
      file: { data, filename: "memory.wav", contentType: "audio/wav" },
      model: "saaras:v4", mode: "codemix", language_code: "unknown",
    }, { timeoutInSeconds: 50 }), 4);
    return Response.json({ transcript: res.transcript.trim(), language: res.language_code ?? null });
  } catch (e) { return fail(e, "transcription"); }
}
