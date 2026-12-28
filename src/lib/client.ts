"use client";
import type { LanguageCode } from "./languages";
import type { CoverDesign } from "./cover";
import type { StyleId } from "./styles";
import type { Narration, Story, Timeline } from "./types";

const OFFLINE = "We couldn't reach WEAVER. Check your connection and try again.";

async function post(url: string, body: object | FormData, signal?: AbortSignal) {
  const form = body instanceof FormData;
  const res = await fetch(url, { method: "POST", signal, body: form ? body : JSON.stringify(body), headers: form ? {} : { "Content-Type": "application/json" } })
    .catch((e) => { if (signal?.aborted) throw e; throw new Error(OFFLINE); });
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    throw new Error(j?.error ?? (res.status === 413 ? "That's too large to send." : "Something went wrong on our side. Please try again."));
  }
  return res;
}

export const transcribe = async (wav: Blob, signal?: AbortSignal): Promise<string> => {
  const f = new FormData(); f.append("file", wav, "memory.wav");
  return (await (await post("/api/transcribe", f, signal)).json()).transcript;
};
export const writeStory = async (memory: string, language: LanguageCode, style: StyleId, signal?: AbortSignal): Promise<{ story: Story; cleaned: string }> =>
  (await post("/api/story", { memory, language, style }, signal)).json();
export const retell = async (story: Story, language: LanguageCode, signal?: AbortSignal): Promise<Story> =>
  (await (await post("/api/story", { story, language }, signal)).json()).story;

export const designCover = async (story: Story, avoid?: CoverDesign, signal?: AbortSignal): Promise<CoverDesign> =>
  (await (await post("/api/cover", { story, avoid }, signal)).json()).design;

/** Reads progress lines. When a line carries `size`, the rest of the response is the file itself. */
async function follow(res: Response, on: (e: any) => void): Promise<Blob | undefined> {
  const reader = res.body!.getReader(); const dec = new TextDecoder();
  let pending = new Uint8Array(), size: number | undefined, got = 0; const file: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read().catch(() => { throw new Error("The connection dropped. Please try again."); });
    if (done) break;
    if (size !== undefined) { file.push(value); got += value.length; continue; }
    const joined = new Uint8Array(pending.length + value.length); joined.set(pending); joined.set(value, pending.length); pending = joined;
    let nl: number;
    while (size === undefined && (nl = pending.indexOf(10)) >= 0) {
      const event = JSON.parse(dec.decode(pending.subarray(0, nl))); pending = pending.slice(nl + 1);
      if (event.error) throw new Error(event.error);
      if (event.size) { size = event.size; file.push(pending); got = pending.length; } else on(event);
    }
  }
  if (size === undefined) return;
  if (got !== size) throw new Error("The film didn't arrive in full. Please try again.");
  return new Blob(file as BlobPart[], { type: "video/mp4" });
}

export async function narrate(story: Story, speaker: string, onProgress: (f: number) => void, signal?: AbortSignal): Promise<Narration> {
  let result: Narration | undefined;
  await follow(await post("/api/narrate", { story, speaker }, signal), (e) => { if (e.narration) result = e.narration; else onProgress(e.done / e.total); });
  if (!result) throw new Error("The narration didn't finish. Please try again.");
  return result;
}
export async function makeFilm(story: Story, audio: string, timeline: Timeline, onProgress: (f: number) => void, signal?: AbortSignal): Promise<Blob> {
  const film = await follow(await post("/api/video", { story, audio, timeline }, signal), (e) => onProgress(e.progress));
  if (!film) throw new Error("The film didn't finish. Please try again.");
  return film;
}

export const mp3Blob = (b64: string) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: "audio/mpeg" });
export const toBase64 = (blob: Blob) => new Promise<string>((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve((r.result as string).split(",")[1]); r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
export const fileName = (title: string, ext: string) => `${title.replace(/[\\/:*?"<>|.\s]+/g, " ").trim().replace(/ /g, "-") || "weaver-story"}.${ext}`;

const RATE = 16000;
/** Turns any recording the browser made into 16 kHz WAV pieces that fit Saaras's 30 second limit, cutting where it's quiet. */
export async function toPieces(recording: Blob): Promise<Blob[]> {
  const ctx = new AudioContext();
  let audio: AudioBuffer;
  try { audio = await ctx.decodeAudioData(await recording.arrayBuffer()); }
  catch { throw new Error("We couldn't read that recording. Please record it again."); }
  finally { void ctx.close(); }
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * RATE)), RATE);
  const src = off.createBufferSource(); src.buffer = audio; src.connect(off.destination); src.start();
  const s = (await off.startRendering()).getChannelData(0);
  const max = 28 * RATE, win = RATE / 5, pieces: Blob[] = [];
  for (let from = 0; from < s.length;) {
    let to = Math.min(s.length, from + max);
    if (to < s.length) {
      let quiet = Infinity, at = to;
      for (let i = to - 8 * RATE; i + win < to; i += win / 4) { let e = 0; for (let j = 0; j < win; j += 8) e += Math.abs(s[i + j]); if (e < quiet) { quiet = e; at = i + win / 2; } }
      to = Math.floor(at);
    }
    if (to - from > RATE * 0.3) pieces.push(wav(s.subarray(from, to)));
    from = to;
  }
  if (!pieces.length) throw new Error("That recording is too short. Please record it again.");
  return pieces;
}
function wav(s: Float32Array): Blob {
  const v = new DataView(new ArrayBuffer(44 + s.length * 2));
  const str = (o: number, t: string) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  str(0, "RIFF"); v.setUint32(4, 36 + s.length * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, s.length * 2, true);
  for (let i = 0; i < s.length; i++) { const x = Math.max(-1, Math.min(1, s[i])); v.setInt16(44 + i * 2, x < 0 ? x * 32768 : x * 32767, true); }
  return new Blob([v], { type: "audio/wav" });
}
