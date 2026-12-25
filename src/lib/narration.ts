import { ffmpegPipe } from "./ffmpeg";
import { askJson, sarvam, UserError, withRetry } from "./server";
import { SCENES, type Caption, type Narration, type SceneCue, type SceneName, type Story } from "./types";

const RATE = 24000;
// bulbul:v4-pro takes 500 characters per request, tags included, and Saaras
// takes 30 seconds of audio. Passages this short satisfy both.
const PASSAGE = 260;
const CAPTION = 62;
// Only tags we have heard v4 Pro perform. It reads most others aloud ("less than
// warm greater than") without a warning, so never add one here without listening.
const TAGS = { plain: "", happy: "<happy>", sad: "<sad>", whisper: "<whisper>", sigh: "[SIGH] ", laugh: "[LAUGH] " } as const;
type Delivery = keyof typeof TAGS;

type Passage = { text: string; endsParagraph: boolean };

/** Splits at the last good break before `max`, preferring clause endings over spaces. */
function splitLong(s: string, max: number): string[] {
  const out: string[] = [];
  let rest = s.trim();
  while (rest.length > max) {
    const head = rest.slice(0, max + 1);
    const clause = Math.max(...[", ", "; ", ": ", " – ", " — ", "، "].map((c) => head.lastIndexOf(c) + (head.lastIndexOf(c) >= 0 ? c.trimEnd().length : 0)));
    const cut = clause > max * 0.4 ? clause : head.lastIndexOf(" ") > 0 ? head.lastIndexOf(" ") : max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

const sentences = (p: string) => p.match(/[^.!?।॥]+(?:[.!?।॥]+["'”’)]*|$)/g)?.map((s) => s.trim()).filter(Boolean) ?? [p];

export function toPassages(body: string): Passage[] {
  const out: Passage[] = [];
  for (const para of body.split(/\n+/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)) {
    let current = "";
    for (const piece of sentences(para).flatMap((s) => splitLong(s, PASSAGE))) {
      if (current && current.length + piece.length + 1 > PASSAGE) { out.push({ text: current, endsParagraph: false }); current = piece; }
      else current = current ? `${current} ${piece}` : piece;
    }
    if (current) out.push({ text: current, endsParagraph: true });
  }
  return out;
}

/** Splits text into captions of similar length, so none is left with a single stray word. */
function balanced(s: string): string[] {
  const n = Math.ceil(s.length / CAPTION);
  if (n < 2) return [s];
  const target = s.length / n;
  let cut = -1, cost = Infinity;
  for (let i = s.indexOf(" "); i > 0; i = s.indexOf(" ", i + 1)) {
    const c = Math.abs(i - target) - (/[,;:–—]/.test(s[i - 1]) ? 14 : 0);
    if (c < cost) { cost = c; cut = i; }
  }
  return cut < 0 ? [s] : [s.slice(0, cut), ...balanced(s.slice(cut + 1))];
}
const toCaptions = (text: string) => sentences(text).flatMap(balanced);

type Direction = { emotion: Delivery; scene: SceneName };

/** Lets 105B direct the reading: one emotion and one picture for each passage. */
async function direct(story: Story, passages: Passage[]): Promise<Direction[]> {
  const { passages: d } = await askJson<{ passages: Direction[] }>("direction", {
    type: "object", additionalProperties: false, required: ["passages"],
    properties: { passages: { type: "array", minItems: passages.length, maxItems: passages.length, items: {
      type: "object", additionalProperties: false, required: ["emotion", "scene"],
      properties: { emotion: { type: "string", enum: Object.keys(TAGS) }, scene: { type: "string", enum: SCENES } } } } },
  }, `You direct an audiobook reading and its illustrated film. For each numbered passage choose:
- emotion: how the narrator performs it. plain = the voice's natural warm storytelling, right for most passages. happy = real joy or fun. sad = loss, someone who is gone, missing them. whisper = a secret, at most once. sigh or laugh = begins with that sound, at most once in the whole story. Use two or three different ones across the story, only where the words call for it.
- scene: the illustration that best fits what the passage is about. home = a house; kitchen = cooking, food, tea; tree = a fruit tree or garden; rain; road = walking, cycling, travelling; train; sea = beach, river, boats; night = moon, sleep, terrace; festival = lamps, celebration; field = village, farm, open land; school; market = shops, buying; letter = reading, writing, remembering, photographs.
Never keep one scene for more than two passages in a row: move to another that fits, and come back to it later if you like. For passages that only reflect, use letter, home, night or road.
Return exactly ${passages.length} items, in order.`,
    `Title: ${story.title}\n\n${passages.map((p, i) => `${i + 1}. ${p.text}`).join("\n")}`, 0.2);
  return passages.map((_, i) => d[i] ?? d.at(-1) ?? { emotion: "plain", scene: "home" });
}

/** Returns the PCM inside a 16-bit mono WAV file. */
function pcmOf(wav: Buffer): Buffer {
  let at = 12;
  while (at + 8 <= wav.length) {
    const size = wav.readUInt32LE(at + 4);
    if (wav.toString("ascii", at, at + 4) === "data") return wav.subarray(at + 8, Math.min(at + 8 + size, wav.length));
    at += 8 + size + (size % 2);
  }
  throw new Error("The audio from Bulbul wasn't a readable WAV file");
}

const seconds = (pcm: Buffer) => pcm.length / 2 / RATE;

/** Finds when speech starts and ends, ignoring the quiet around it. */
function speechSpan(pcm: Buffer): [number, number] {
  const step = RATE / 100;
  const loud: number[] = [];
  for (let i = 0; i + step < pcm.length / 2; i += step) {
    let sum = 0;
    for (let j = 0; j < step; j += 4) sum += Math.abs(pcm.readInt16LE((i + j) * 2));
    if (sum / (step / 4) > 260) loud.push(i / RATE);
  }
  return loud.length ? [loud[0], loud.at(-1)! + 0.01] : [0, seconds(pcm)];
}

async function speak(text: string, emotion: Delivery, story: Story, speaker: string) {
  const res = await withRetry(() => sarvam().textToSpeech.convert({
    // Brackets in the story itself must not be taken for tags.
    text: TAGS[emotion] + text.replace(/[<>[\]]/g, " "),
    language_code: story.language,
    model: "bulbul:v4-pro",
    speaker: speaker as never,
    speech_sample_rate: RATE,
    output_audio_codec: "wav",
  }, { timeoutInSeconds: 90 }), 7);
  if (!res.audios?.[0]) throw new Error("Bulbul returned no audio");
  const wav = Buffer.from(res.audios[0], "base64");
  return { wav, pcm: pcmOf(wav) };
}

/** Maps a position in the text (0 to 1) to a time, using the word timings Saaras hears in the narration. */
async function textClock(wav: Buffer, pcm: Buffer, language: string): Promise<(f: number) => number> {
  const [from, to] = speechSpan(pcm);
  const even = (f: number) => from + (to - from) * f;
  if (seconds(pcm) > 29.5) return even;
  try {
    const res = await withRetry(() => sarvam().speechToText.transcribe({
      file: { data: wav, filename: "passage.wav", contentType: "audio/wav" },
      model: "saaras:v4", language_code: language as never, timestamp_granularity: "word",
    }, { timeoutInSeconds: 40 }), 3);
    const words = (res.words ?? []).filter((w) => w.start != null && w.end != null) as { text: string; start: number; end: number }[];
    if (words.length < 3) return even;
    const total = words.reduce((n, w) => n + w.text.length + 1, 0);
    return (f) => {
      if (f <= 0) return Math.min(from, words[0].start);
      if (f >= 1) return Math.max(to, words.at(-1)!.end);
      let seen = 0;
      let best = words[0].start, gap = Infinity;
      for (const w of words) {
        if (Math.abs(seen / total - f) < gap) { gap = Math.abs(seen / total - f); best = w.start; }
        seen += w.text.length + 1;
      }
      return best;
    };
  } catch (e) {
    // The narration itself is fine, so space the captions evenly instead.
    console.warn("[weaver] word timings unavailable:", (e as Error).message);
    return even;
  }
}

export async function narrate(story: Story, speaker: string, onProgress: (done: number, total: number) => void): Promise<Narration> {
  const passages = toPassages(story.body);
  if (!passages.length) throw new UserError("There's no story to narrate yet.");
  const total = passages.length;
  onProgress(0, total);
  const directions = await direct(story, passages);

  // v4 Pro allows only a few requests in flight per account.
  const spoken: { pcm: Buffer; clock: (f: number) => number }[] = new Array(total);
  let next = 0, done = 0;
  await Promise.all(Array.from({ length: 2 }, async () => {
    while (next < total) {
      const i = next++;
      const { wav, pcm } = await speak(passages[i].text, directions[i].emotion, story, speaker);
      spoken[i] = { pcm, clock: await textClock(wav, pcm, story.language) };
      onProgress(++done, total);
    }
  }));

  const parts: Buffer[] = [];
  const captions: Caption[] = [];
  const scenes: SceneCue[] = [];
  let at = 0;
  passages.forEach((p, i) => {
    const { pcm, clock } = spoken[i];
    const lines = toCaptions(p.text);
    const chars = lines.reduce((n, l) => n + l.length + 1, 0);
    let seen = 0;
    for (const line of lines) {
      const start = at + clock(seen / chars);
      seen += line.length + 1;
      captions.push({ text: line, start, end: at + clock(seen / chars) });
    }
    const pause = i === total - 1 ? 0.4 : p.endsParagraph ? 0.65 : 0.2;
    const length = seconds(pcm) + pause;
    const last = scenes.at(-1);
    if (last?.scene === directions[i].scene) last.end = at + length;
    else scenes.push({ scene: directions[i].scene, start: at, end: at + length });
    parts.push(pcm, Buffer.alloc(Math.round(pause * RATE) * 2));
    at += length;
  });
  // Hold each caption through short gaps so the text doesn't blink.
  captions.forEach((c, i) => {
    const following = captions[i + 1]?.start ?? at;
    c.end = following - c.end < 0.9 ? following : c.end + 0.4;
  });

  const mp3 = await ffmpegPipe(["-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", "pipe:0", "-c:a", "libmp3lame", "-b:a", "96k", "-f", "mp3", "pipe:1"], Buffer.concat(parts));
  return { audio: mp3.toString("base64"), duration: at, captions, scenes, speaker, emotions: directions.map((d) => d.emotion) };
}
