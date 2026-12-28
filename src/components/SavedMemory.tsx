"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fileName } from "@/lib/client";
import { languageOf } from "@/lib/languages";
import { deleteMemory, getMedia, getMemory, sameStory, updateMemory, writeDraft, type Memory } from "@/lib/library";
import { styleOf } from "@/lib/styles";
import { AudioPlayer } from "./AudioPlayer";
import { Cover } from "./Cover";
import { madeOn, storyFont } from "./Library";
import { performed, Share } from "./Studio";

type Loaded = { m: Memory; audio?: string; film?: { blob: Blob; url: string }; cover?: Blob };

export function SavedMemory({ id }: { id: string }) {
  const router = useRouter();
  const [it, setIt] = useState<Loaded | "missing" | "failed" | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    let gone = false; const urls: string[] = [];
    const url = (b: Blob) => { const u = URL.createObjectURL(b); urls.push(u); return u; };
    (async () => {
      const m = await getMemory(id);
      if (gone) return;
      if (!m) { setIt("missing"); return; }
      // A damaged file shouldn't hide the story.
      const [audio, film, cover] = await Promise.all((["audio", "film", "cover"] as const).map((k) => getMedia(id, k).catch(() => undefined)));
      if (!gone) setIt({ m, audio: audio && url(audio), film: film && { blob: film, url: url(film) }, cover });
    })().catch(() => { if (!gone) setIt("failed"); });
    return () => { gone = true; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [id]);

  if (!it) return null;
  if (it === "missing" || it === "failed") return (
    <section className="py-14">
      <h1 className="font-serif text-4xl leading-tight">{it === "missing" ? "This memory isn't here" : "This memory couldn't be opened"}</h1>
      <p className="mt-3 max-w-xl text-lg text-brown">{it === "missing" ? "It may have been deleted, or saved in a different browser or on another device." : "This browser isn't letting WEAVER read what it saved. If you're in a private window, try a normal one."}</p>
      <Link href="/memories" className="btn mt-8">Back to My memories</Link>
    </section>
  );

  const { m, audio, film } = it;
  const { story, reading } = m;
  const voice = reading && languageOf(reading.story.language)?.voices.find((v) => v.id === reading.speaker)?.name;
  const lostFilm = !!m.film && !film, lostAudio = !!reading && !audio;
  const older = [audio && !sameStory(reading?.story, story) && "narration", film && !(sameStory(m.film?.story, story) && m.film?.speaker === reading?.speaker) && "film"].filter(Boolean);

  const carryOn = () => { writeDraft({ id, memory: m.memory, story, language: story.language, resume: true }); router.push("/create"); };
  const remove = async () => {
    if (!window.confirm(`Delete “${story.title}”, with its narration, film and cover? This can't be undone.`)) return;
    try { await deleteMemory(id); router.push("/memories"); } catch { setProblem("It couldn't be deleted. Please try again."); }
  };

  return (
    <article>
      <Link href="/memories" className="link inline-flex items-center">Back to My memories</Link>
      <h1 lang={story.language} style={storyFont(story.language)} className="mt-3 text-4xl leading-tight sm:text-5xl">{story.title}</h1>
      <p className="mt-3 text-lg text-brown">{madeOn(m.created)} · {languageOf(story.language)?.name}{styleOf(story.style) && ` · ${styleOf(story.style)!.name}`}{voice && ` · Read by ${voice}`}</p>

      <div className={`mt-8 grid items-start gap-10 ${film ? "md:grid-cols-[minmax(0,20rem)_1fr] md:gap-14" : ""}`}>
        {film && (
          <div className="mx-auto w-full max-w-80">
            <video src={film.url} controls playsInline preload="metadata" poster={m.thumb} className="aspect-[9/16] w-full object-cover rounded-[18px] bg-sand shadow-[0_24px_50px_-24px_rgb(43_39_36/.6)]" aria-label={`Film: ${story.title}`} />
            <div className="mt-6 flex flex-col gap-3">
              <a className="btn" href={film.url} download={fileName(story.title, "mp4")}>Download the film</a>
              <Share blob={film.blob} title={story.title} />
            </div>
          </div>
        )}
        <div className="min-w-0">
          {audio && reading && (
            <section aria-label="Narration" className="mb-9">
              <AudioPlayer src={audio} duration={reading.duration} label={story.title} />
              <p className="mt-3 text-base text-brown">Read by {voice} on Bulbul v4 Pro{performed(reading.emotions)}. <a className="link" href={audio} download={fileName(story.title, "mp3")}>Download the audio</a></p>
            </section>
          )}
          {(lostFilm || lostAudio) && <p className="mb-7 rounded-xl border-2 border-dashed border-sand p-4 text-brown">The {[lostAudio && "narration", lostFilm && "film"].filter(Boolean).join(" and ")} couldn't be found on this device. The story is safe, and you can make {lostAudio && lostFilm ? "them" : "it"} again.</p>}
          {!!older.length && <p className="mb-7 rounded-xl border-2 border-dashed border-sand p-4 text-brown">You've changed this story since its {older.join(" and ")} {older.length > 1 ? "were" : "was"} made.</p>}
          <div lang={story.language} style={storyFont(story.language)} className="max-w-[38rem] whitespace-pre-line text-xl leading-[1.75]">{story.body}</div>
          {m.memory && (
            <details className="mt-9 border-y-2 border-dashed border-sand py-3">
              <summary className="min-h-11 cursor-pointer py-2 font-medium">What you told us</summary>
              <p className="whitespace-pre-line pb-3 text-brown">{m.memory}</p>
            </details>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <button type="button" className="btn-quiet !min-h-14 w-full sm:w-auto" onClick={carryOn}>{film && !older.length ? "Edit, or try another voice" : audio && !older.length ? "Make the film" : "Finish this story"}</button>
            <button type="button" className="link !text-rust" onClick={remove}>Delete this memory</button>
          </div>
        </div>
      </div>
      <div className="mt-14 border-t-2 border-dashed border-sand pt-12">
        <Cover story={story} cover={m.cover} stored={it.cover} onChange={(cover, blob) => {
          setIt((x) => (x && typeof x === "object" ? { ...x, m: { ...x.m, cover }, cover: blob } : x));
          void updateMemory(id, { cover }, { kind: "cover", blob }).then((found) => setProblem(found ? "" : "This memory has been deleted, so the new cover wasn't saved."), () => setProblem("This browser couldn't save the new cover. Download it to keep it."));
        }} />
        {problem && <p role="alert" className="mt-4 text-rust">{problem}</p>}
      </div>
    </article>
  );
}
