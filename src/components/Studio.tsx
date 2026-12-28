"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as api from "@/lib/client";
import { LANGUAGES, languageOf, type LanguageCode } from "@/lib/languages";
import * as library from "@/lib/library";
import { STYLES, styleOf, type StyleId } from "@/lib/styles";
import { LIMITS, type Narration, type Story } from "@/lib/types";
import { AudioPlayer } from "./AudioPlayer";
import { Cover } from "./Cover";
import { Recorder } from "./Recorder";

const STEPS = ["Remember", "Read", "Listen", "Watch"] as const;
type Busy = { label: string; note?: string; progress?: number };
type Recording = { blob: Blob; url: string; seconds: number };
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function Studio() {
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"speak" | "write">("speak");
  const [recording, setRecording] = useState<Recording | null>(null);
  const [recordingNow, setRecordingNow] = useState(false);
  const [text, setText] = useState("");
  const [language, setLanguage] = useState<LanguageCode>("en-IN");
  const [style, setStyle] = useState<StyleId>("heartwarming");
  const [memory, setMemory] = useState("");
  const [story, setStory] = useState<Story | null>(null);
  const [speaker, setSpeaker] = useState(LANGUAGES[0].voices[0].id);
  const [narration, setNarration] = useState<(Narration & { url: string; story: Story }) | null>(null);
  const [film, setFilm] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [error, setError] = useState<{ message: string; retry: () => void } | null>(null);
  const abort = useRef<AbortController | null>(null);
  // Pieces already transcribed, so a retry doesn't repeat them.
  const heard = useRef<{ blob: Blob; pieces: Blob[]; done: (string | undefined)[] } | null>(null);
  // Earlier versions of the story by language, so switching back doesn't translate a translation.
  const versions = useRef<Partial<Record<LanguageCode, Story>>>({});
  const heading = useRef<HTMLHeadingElement>(null);

  // This story's place in My memories, and whether part of it couldn't be saved there.
  const id = useRef<string | undefined>(undefined);
  const [unsaved, setUnsaved] = useState(false);
  const [cover, setCover] = useState<{ saved: library.SavedCover; blob?: Blob } | null>(null);
  const keep = (change: Partial<library.Memory>, file?: { kind: library.MediaKind; blob: Blob }) => {
    if (id.current) void library.updateMemory(id.current, change, file).then((found) => { if (!found) setUnsaved(true); }, () => setUnsaved(true));
  };
  const keepNew = async (memory: string, story: Story) => {
    id.current = undefined; setUnsaved(false); setCover(null);
    try { id.current = await library.addMemory(memory, story); } catch { setUnsaved(true); }
  };

  useEffect(() => {
    const d = library.readDraft();
    if (!d) return;
    setText(d.text ?? ""); if (d.text) setMode("write");
    if (d.language && languageOf(d.language)) setLanguage(d.language);
    const told = styleOf(d.style ?? d.story?.style); if (told) setStyle(told.id);
    if (!d.story || !languageOf(d.story.language)) return;
    setStory(d.story); setMemory(d.memory ?? ""); setSpeaker(languageOf(d.story.language)!.voices[0].id); setStep(1);
    id.current = d.id;
    if (!d.id) { void keepNew(d.memory ?? "", d.story).then(() => library.writeDraft({ ...d, id: id.current })); return; }
    // Bring back the reading and film too, if this story had them.
    void (async () => {
      const saved = await library.getMemory(d.id!);
      if (!saved) { setUnsaved(true); return; }
      if (saved.cover) { const blob = await library.getMedia(d.id!, "cover").catch(() => undefined); setCover((c) => c ?? { saved: saved.cover!, blob }); }
      const blob = saved.reading && (await library.getMedia(d.id!, "audio"));
      if (!saved.reading || !blob) return;
      const audio = await api.toBase64(blob);
      const film = saved.film && saved.film.speaker === saved.reading.speaker && library.sameStory(saved.film.story, saved.reading.story) ? await library.getMedia(d.id!, "film") : undefined;
      setNarration((n) => n ?? { ...saved.reading!, audio, url: URL.createObjectURL(blob) });
      if (film) setFilm((f) => f ?? { blob: film, url: URL.createObjectURL(film) });
      if (languageOf(saved.reading.story.language)?.code === d.story!.language) setSpeaker(saved.reading.speaker);
      if (d.resume) setStep((n) => (n === 1 ? 2 : n));
    })().catch(() => { /* The story is still here; it can be read again. */ });
  }, []);
  useEffect(() => { if (text || story) library.writeDraft({ id: id.current, text, language, style, memory, story }); }, [text, language, style, memory, story]);
  useEffect(() => () => abort.current?.abort(), []);

  const go = (n: number) => { setStep(n); setError(null); window.scrollTo({ top: 0 }); setTimeout(() => heading.current?.focus({ preventScroll: true })); };

  async function run(first: Busy, work: (signal: AbortSignal) => Promise<void>) {
    const a = (abort.current = new AbortController());
    setError(null); setBusy(first);
    try { await work(a.signal); }
    catch (e) { if (!a.signal.aborted) setError({ message: (e as Error).message, retry: () => void run(first, work) }); }
    finally { if (abort.current === a) setBusy(null); }
  }

  const drop = () => { if (narration) URL.revokeObjectURL(narration.url); if (film) URL.revokeObjectURL(film.url); setNarration(null); setFilm(null); };

  const weave = () => run({ label: mode === "speak" ? "Listening to your memory" : "Writing your story" }, async (signal) => {
    let said = text.trim();
    if (mode === "speak") {
      const { blob } = recording!;
      if (heard.current?.blob !== blob) { const pieces = await api.toPieces(blob); heard.current = { blob, pieces, done: [] }; }
      const h = heard.current!;
      for (let i = 0; i < h.pieces.length; i++) {
        if (h.pieces.length > 1) setBusy({ label: "Listening to your memory", progress: i / h.pieces.length });
        h.done[i] ??= await api.transcribe(h.pieces[i], signal);
      }
      said = h.done.join(" ").trim();
      if (said.length < 3) throw new Error("We couldn't hear any words in that recording. Try again a little closer to the microphone.");
      setMemory(said);
      setBusy({ label: "Writing your story", note: said });
    }
    const r = await api.writeStory(said, language, style, signal);
    await keepNew(r.cleaned, r.story);
    drop(); versions.current = { [language]: r.story };
    setMemory(r.cleaned); setStory(r.story); setSpeaker(languageOf(language)!.voices[0].id); go(1);
  });

  const rewrite = () => run({ label: "Writing it again" }, async (signal) => {
    const r = await api.writeStory(memory.trim(), story!.language, style, signal);
    drop(); versions.current = { [r.story.language]: r.story }; setStory(r.story); keep({ story: r.story, memory: r.cleaned });
  });

  const [target, setTarget] = useState<LanguageCode | null>(null);
  const lang = languageOf(target ?? story?.language ?? "en-IN")!;
  const pickLanguage = (code: LanguageCode) => { setTarget(code); setSpeaker(languageOf(code)!.voices[0].id); };

  const listen = () => run({ label: "Preparing the reading" }, async (signal) => {
    let s = story!;
    if (lang.code !== s.language) {
      setBusy({ label: `Retelling it in ${lang.name}` });
      s = versions.current[lang.code] ?? (await api.retell(s, lang.code, signal));
      versions.current[lang.code] = s; setStory(s); setTarget(null);
    }
    setBusy({ label: "Bulbul is reading your story", progress: 0 });
    const n = await api.narrate(s, speaker, (progress) => setBusy({ label: "Bulbul is reading your story", progress }), signal);
    const blob = api.mp3Blob(n.audio);
    drop(); setNarration({ ...n, story: s, url: URL.createObjectURL(blob) });
    setUnsaved(!id.current);
    // Many stories pass through a home, so another scene makes a more telling picture.
    const pick = n.scenes.find((x) => x.scene !== "home") ?? n.scenes[0];
    const thumb = pick && (await library.drawThumb(pick.scene));
    keep({ story: s, reading: library.readingOf(n, s), ...(thumb && { thumb }) }, { kind: "audio", blob });
  });

  const makeFilm = () => {
    go(3);
    if (film) return;
    void run({ label: "Stitching your film", progress: 0 }, async (signal) => {
      const { audio, duration, captions, scenes, story: told } = narration!;
      const blob = await api.makeFilm(told, audio, { duration, captions, scenes }, (progress) => setBusy({ label: "Stitching your film", progress }), signal);
      setFilm({ blob, url: URL.createObjectURL(blob) });
      keep({ film: { story: told, speaker: narration!.speaker } }, { kind: "film", blob });
    });
  };

  const edit = (change: Partial<Story>) => { const s = { ...story!, ...change }; setStory(s); versions.current = { [s.language]: s }; keep({ story: s }); };
  const startOver = () => {
    if (unsaved && !window.confirm("Start a new story? This one couldn't be saved in My memories, so download anything you want to keep first.")) return;
    abort.current?.abort(); drop(); if (recording) URL.revokeObjectURL(recording.url);
    setRecording(null); setText(""); setMemory(""); setStory(null); setTarget(null); setMode("speak"); versions.current = {}; heard.current = null;
    library.clearDraft(); id.current = undefined; setUnsaved(false); setCover(null); setBusy(null); go(0);
  };

  const fresh = narration && library.sameStory(narration.story, story) && !target;
  const reach = [true, !!story, !!story, !!fresh];
  const ready = mode === "speak" ? !!recording : text.trim().length >= LIMITS.memoryMin;
  const coverPanel = story && fresh && <Cover key={`${story.language}/${story.title}`} story={story} cover={cover?.saved} stored={cover?.blob} auto onChange={(saved, blob) => { setCover({ saved, blob }); keep({ cover: saved }, { kind: "cover", blob }); }} />;
  const face = (code: string) => ({ fontFamily: `"${languageOf(code)!.font}", "Tiro Devanagari Hindi", serif` });
  const h = "font-serif text-4xl leading-tight outline-none sm:text-5xl";

  return (
    <>
      <nav aria-label="Steps" className="mb-10 mt-2">
        <ol className="grid grid-cols-4 gap-2 sm:gap-4">
          {STEPS.map((name, i) => (
            <li key={name}>
              <button type="button" disabled={!reach[i] || !!busy || recordingNow} aria-current={i === step ? "step" : undefined} onClick={() => (i === 3 ? makeFilm() : go(i))} className="block min-h-11 w-full text-left disabled:cursor-default">
                <span className={`thread block ${i <= step ? "text-terracotta" : "text-sand"}`} aria-hidden />
                <span className={`mt-2 block text-base ${i === step ? "font-semibold text-ink" : "text-brown"}`}>{name}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {step === 0 && !busy && (
        <section>
          <h1 ref={heading} tabIndex={-1} className={h}>What do you remember?</h1>
          <p className="mt-3 text-lg text-brown">A person, a meal, a journey, an ordinary afternoon. Small memories make good stories.</p>
          <div className="patch mt-8 p-6 sm:p-9">
            <div className="relative z-10 mx-auto grid max-w-xs grid-cols-2 rounded-xl bg-ivory p-1" role="group" aria-label="How to tell it">
              {(["speak", "write"] as const).map((m) => (
                <button key={m} type="button" aria-pressed={mode === m} disabled={recordingNow} onClick={() => { setMode(m); setError(null); }} className={`min-h-11 rounded-lg font-medium ${mode === m ? "bg-indigo text-cream" : "text-brown"}`}>{m === "speak" ? "Say it" : "Write it"}</button>
              ))}
            </div>
            <div className="relative z-10 mt-6">
              {mode === "speak" ? (
                <Recorder recording={recording} onBusy={setRecordingNow}
                  onRecorded={(blob, seconds) => setRecording({ blob, seconds, url: URL.createObjectURL(blob) })}
                  onClear={() => { if (recording) URL.revokeObjectURL(recording.url); setRecording(null); setError(null); }} />
              ) : (
                <>
                  <label htmlFor="memory" className="sr-only">Your memory</label>
                  <textarea id="memory" value={text} onChange={(e) => setText(e.target.value)} maxLength={LIMITS.memoryMax} rows={9} className="field min-h-60 resize-y font-serif !text-xl leading-relaxed"
                    placeholder="When I was small, my grandmother used to… Write it however it comes to you, in any language." />
                </>
              )}
            </div>
          </div>
          <div className="mt-9"><StylePicker value={style} onChange={setStyle} /></div>
          <div className="mt-7 flex flex-wrap items-end justify-between gap-5">
            <label className="block w-full sm:w-64"><span className="mb-1.5 block font-medium">Write the story in</span><LanguageSelect value={language} onChange={setLanguage} /></label>
            <button type="button" className="btn w-full sm:w-auto" disabled={!ready || recordingNow} onClick={weave}>Weave my story</button>
          </div>
        </section>
      )}

      {step === 1 && story && !busy && (
        <section>
          <h1 ref={heading} tabIndex={-1} className="sr-only">Read your story</h1>
          <p className="text-lg text-brown">Read it through, and change anything that isn't how it happened.</p>
          <div className="patch mt-6 p-7 sm:p-12" style={{ "--stitch": "var(--color-terracotta)" } as React.CSSProperties}>
            <label htmlFor="title" className="sr-only">Title</label>
            <Grow id="title" value={story.title} max={LIMITS.titleMax} lang={story.language} style={face(story.language)} className="text-4xl leading-tight sm:text-5xl" onChange={(v) => edit({ title: v.replace(/\n/g, " ") })} />
            <label htmlFor="body" className="sr-only">Story</label>
            <Grow id="body" value={story.body} max={LIMITS.storyMax} lang={story.language} style={face(story.language)} className="mt-6 text-xl leading-[1.75]" onChange={(v) => edit({ body: v })} />
          </div>
          <p className="mt-3 text-base text-brown">{words(story.body)} words{styleOf(story.style) && `, told in the ${styleOf(story.style)!.name.toLowerCase()} style`}. Tap the title or story to edit. {unsaved ? "This browser couldn't save it in My memories." : "Saved in My memories on this device."}</p>
          <details className="mt-6 border-y-2 border-dashed border-sand py-3">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">What you told us, and how it's told</summary>
            <label htmlFor="heard" className="block text-brown">If something was misheard, correct it here. You can choose another style too.</label>
            <textarea id="heard" value={memory} onChange={(e) => setMemory(e.target.value)} maxLength={LIMITS.memoryMax} rows={5} className="field mt-3 resize-y" />
            <div className="mt-5"><StylePicker value={style} onChange={setStyle} /></div>
            <button type="button" className="btn-quiet mb-3 mt-5" disabled={memory.trim().length < LIMITS.memoryMin} onClick={rewrite}>Write the story again</button>
          </details>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <button type="button" className="link" onClick={startOver}>Start a new story</button>
            <button type="button" className="btn w-full sm:w-auto" disabled={!story.title.trim() || !story.body.trim()} onClick={() => go(2)}>Choose a voice</button>
          </div>
        </section>
      )}

      {step === 2 && story && !busy && (
        <section>
          <h1 ref={heading} tabIndex={-1} className={h}>{fresh ? "Listen to your story" : "Who should tell it?"}</h1>
          {fresh && (
            <div className="patch mt-8 p-7 sm:p-10" style={{ "--stitch": "var(--color-terracotta)" } as React.CSSProperties}>
              <div className="relative z-10">
                <p lang={story.language} className="mb-5 text-3xl leading-snug" style={face(story.language)}>{story.title}</p>
                <AudioPlayer src={narration.url} duration={narration.duration} label={story.title} />
                <p className="mt-4 text-base text-brown">Read by {lang.voices.find((v) => v.id === narration.speaker)?.name} on Bulbul v4 Pro{performed(narration.emotions)}.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" className="btn w-full sm:w-auto" onClick={makeFilm}>{film ? "Watch the film" : "Make the film"}</button>
                  <a className="btn-quiet w-full !min-h-14 sm:w-auto" href={narration.url} download={api.fileName(story.title, "mp3")}>Download the audio</a>
                </div>
              </div>
            </div>
          )}
          {fresh && <div className="mt-12">{coverPanel}</div>}
          {narration && !fresh && <p className="mt-4 text-lg text-brown">You've changed the story or its language since the last reading, so it needs a new one.</p>}
          {fresh && <h2 className="mt-12 font-serif text-3xl">Try another voice</h2>}
          <div className="mt-7 max-w-xs">
            <label className="block"><span className="mb-1.5 block font-medium">Language</span><LanguageSelect value={lang.code} onChange={pickLanguage} /></label>
          </div>
          <fieldset className="mt-7">
            <legend className="mb-2.5 font-medium">Voice</legend>
            {lang.voiceNote && <p className="mb-3 text-brown">{lang.voiceNote}</p>}
            <div className="grid grid-cols-2 gap-2.5">
              {lang.voices.map((v) => (
                <label key={v.id} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 border-sand px-3 py-2.5 sm:px-4 has-checked:border-terracotta has-checked:bg-cream has-focus-visible:outline-3 has-focus-visible:outline-indigo">
                  <input type="radio" name="voice" className="h-5 w-5 accent-terracotta outline-none" checked={speaker === v.id} onChange={() => setSpeaker(v.id)} />
                  <span className="leading-tight"><span className="block font-semibold">{v.name}</span><span className="text-base text-brown">{v.style}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
            <button type="button" className="link" onClick={() => go(1)}>Back to the story</button>
            <button type="button" className={fresh ? "btn-quiet !min-h-14 w-full sm:w-auto" : "btn w-full sm:w-auto"} onClick={listen}>
              {lang.code !== story.language ? `Retell and read in ${lang.name}` : fresh ? "Read it again" : "Read my story"}
            </button>
          </div>
        </section>
      )}

      {step === 3 && story && !busy && (
        <section>
          <h1 ref={heading} tabIndex={-1} lang={story.language} className={h} style={face(story.language)}>{story.title}</h1>
          {film && (
            <div className="mt-8 grid items-center gap-8 sm:grid-cols-[minmax(0,20rem)_1fr] sm:gap-12">
              <video src={film.url} controls playsInline autoPlay className="aspect-[9/16] w-full rounded-[18px] bg-sand shadow-[0_24px_50px_-24px_rgb(43_39_36/.6)]" aria-label={`Film: ${story.title}`} />
              <div className="flex flex-col items-stretch gap-3 sm:items-start">
                <p className="text-lg text-brown">{unsaved ? "Your film is ready, but this browser couldn't save all of it in My memories. Download it to keep it." : <>Your film is ready, and saved in <Link href="/memories" className="link">My memories</Link> on this device.</>}</p>
                <a className="btn mt-2" href={film.url} download={api.fileName(story.title, "mp4")}>Download the film</a>
                <Share blob={film.blob} title={story.title} />
                <button type="button" className="btn-quiet !min-h-14" onClick={() => go(1)}>Back to the story</button>
                <button type="button" className="link self-start" onClick={startOver}>Start a new story</button>
              </div>
            </div>
          )}
          {film && <div className="mt-14 border-t-2 border-dashed border-sand pt-12">{coverPanel}</div>}
          {!film && <button type="button" className="link mt-6" onClick={() => go(2)}>Back to the narration</button>}
        </section>
      )}

      {busy && <Working {...busy} onCancel={() => { abort.current?.abort(); setBusy(null); if (step === 3) go(2); }} />}
      {error && !busy && (
        <div role="alert" className="mt-7 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-rust bg-cream p-5">
          <p className="min-w-0 flex-1 basis-60 font-medium text-rust">{error.message}</p>
          <button type="button" className="btn-quiet" onClick={error.retry}>Try again</button>
        </div>
      )}
    </>
  );
}

function StylePicker({ value, onChange }: { value: StyleId; onChange: (s: StyleId) => void }) {
  return (
    <fieldset>
      <legend className="mb-2.5 font-medium">How should it be told?</legend>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {STYLES.map((s) => (
          <label key={s.id} className="flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border-2 border-sand px-4 py-2.5 has-checked:border-terracotta has-checked:bg-cream has-focus-visible:outline-3 has-focus-visible:outline-indigo">
            <input type="radio" name="style" value={s.id} className="h-5 w-5 shrink-0 accent-terracotta outline-none" checked={value === s.id} onChange={() => onChange(s.id)} />
            <span className="leading-tight"><span className="block font-semibold">{s.name}</span><span className="mt-0.5 block text-base text-brown">{s.what}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function LanguageSelect({ value, onChange }: { value: LanguageCode; onChange: (c: LanguageCode) => void }) {
  return (
    <select className="field min-h-14" value={value} onChange={(e) => onChange(e.target.value as LanguageCode)}>
      {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.code === "en-IN" ? l.name : `${l.name} (${l.native})`}</option>)}
    </select>
  );
}

/** A textarea that is exactly as tall as its text. */
function Grow({ id, value, max, onChange, className, style, lang }: { id: string; value: string; max: number; onChange: (v: string) => void; className: string; style: React.CSSProperties; lang: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const fit = () => { const t = ref.current; if (t) { t.style.height = "0"; t.style.height = `${t.scrollHeight}px`; } };
    fit(); void document.fonts.ready.then(fit); window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);
  return <textarea ref={ref} id={id} lang={lang} value={value} maxLength={max} rows={1} style={style} onChange={(e) => onChange(e.target.value)} className={`relative z-10 block w-full resize-none overflow-hidden rounded-md bg-transparent focus:outline-3 focus:outline-offset-4 focus:outline-indigo ${className}`} />;
}

function Working({ label, note, progress, onCancel }: Busy & { onCancel: () => void }) {
  const pct = progress === undefined ? undefined : Math.round(progress * 100);
  return (
    <section className="py-14 text-center">
      <h1 role="status" className="font-serif text-4xl leading-tight">{label}</h1>
      <div className="relative mx-auto mt-10 h-1 max-w-md" role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="thread text-sand" />
        <div className={`thread absolute left-0 top-0 overflow-hidden text-terracotta ${pct === undefined ? "sewing" : "transition-[width] duration-500"}`} style={pct === undefined ? undefined : { width: `${Math.max(3, pct)}%` }} />
      </div>
      {pct !== undefined && <p className="mt-5 tabular-nums text-brown">{pct}%</p>}
      {note && <p className="mx-auto mt-9 max-h-60 max-w-xl overflow-y-auto font-serif text-xl leading-relaxed text-brown">“{note}”</p>}
      <button type="button" className="btn-quiet mt-10" onClick={onCancel}>Cancel</button>
    </section>
  );
}

export function Share({ blob, title }: { blob: Blob; title: string }) {
  const file = new File([blob], api.fileName(title, "mp4"), { type: "video/mp4" });
  if (!navigator.canShare?.({ files: [file] })) return null;
  return <button type="button" className="btn-quiet !min-h-14" onClick={() => void navigator.share({ files: [file], title }).catch(() => {})}>Send to family</button>;
}

const MOMENTS: Record<string, string> = { happy: "a happy moment", sad: "a sad one", whisper: "a whisper", sigh: "a sigh", laugh: "a laugh" };
export function performed(emotions: string[]) {
  const m = [...new Set(emotions)].flatMap((e) => MOMENTS[e] ?? []);
  if (!m.length) return "";
  if (m[0] === "a sad one") m[0] = "a sad moment";
  return `, with ${m.length === 1 ? m[0] : `${m.slice(0, -1).join(", ")} and ${m.at(-1)}`}`;
}
