import { explain } from "./server";

/** Streams progress as JSON lines, so long work never looks frozen and never hits a response size limit. */
export function progressStream(req: Request, step: string, work: (send: (event: object) => void, raw: (b: Uint8Array) => Promise<void>, signal: AbortSignal) => Promise<void>) {
  const enc = new TextEncoder();
  const stop = new AbortController();
  req.signal.addEventListener("abort", () => stop.abort());
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const w = writable.getWriter();
  const send = (e: object) => void w.write(enc.encode(JSON.stringify(e) + "\n")).catch(() => stop.abort());
  work(send, (b) => w.write(b), stop.signal)
    .catch((e) => { if (!stop.signal.aborted) send({ error: explain(e, step).message }); })
    .finally(() => w.close().catch(() => {}));
  return new Response(readable, { headers: { "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
