"use client";
import { useEffect, useRef, useState } from "react";
import { designCover, fileName } from "@/lib/client";
import type { CoverDesign } from "@/lib/cover";
import { languageOf } from "@/lib/languages";
import type { SavedCover } from "@/lib/library";
import type { Story } from "@/lib/types";

const canvas = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });

/** Draws a design with this story's title, as a full JPEG and a small one for the library. */
async function render(design: CoverDesign, story: Story): Promise<{ blob: Blob; thumb: string }> {
  const { COVER_H, COVER_W, drawCover } = await import("@/lib/cover");
  const font = languageOf(story.language)!.font;
  // Canvas doesn't wait for web fonts, so load the title's letters first.
  await Promise.all([document.fonts.load(`80px "${font}"`, story.title), document.fonts.load('80px "Tiro Devanagari Hindi"', story.title), document.fonts.load('600 27px "Mukta"', "WEAVER")]);
  const full = canvas(COVER_W, COVER_H);
  drawCover(full.getContext("2d")!, canvas, design, story.title, font);
  const small = canvas(480, 600), s = small.getContext("2d")!;
  s.imageSmoothingQuality = "high"; s.drawImage(full, 0, 0, 480, 600);
  const blob = await new Promise<Blob | null>((r) => full.toBlob(r, "image/jpeg", 0.93));
  if (!blob) throw new Error("The cover couldn't be drawn. Please try again.");
  return { blob, thumb: small.toDataURL("image/jpeg", 0.85) };
}

/**
 * A story's cover. The one on show is only replaced once a new one has been drawn, so a failed attempt never loses it.
 * `auto` makes the first cover without being asked. `stored` is the saved picture, if there is one.
 */
export function Cover({ story, cover, stored, auto, onChange }: { story: Story; cover?: SavedCover; stored?: Blob; auto?: boolean; onChange: (c: SavedCover, blob: Blob) => void }) {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);
  const started = useRef(false);
  const shown = useRef<Blob | null>(null);
  const show = (blob: Blob) => { shown.current = blob; setUrl((old) => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(blob); }); };
  const current = !!cover && cover.title === story.title && cover.language === story.language;

  async function work(design: (signal: AbortSignal) => CoverDesign | Promise<CoverDesign>, earlier: CoverDesign[]) {
    abort.current?.abort();
    const a = (abort.current = new AbortController());
    setBusy(true); setError("");
    try {
      const d = await design(a.signal);
      const { blob, thumb } = await render(d, story);
      if (a.signal.aborted) return;
      show(blob); onChange({ design: d, title: story.title, language: story.language, thumb, earlier: earlier.slice(0, 5) }, blob);
    } catch (e) { if (!a.signal.aborted) setError((e as Error).message); }
    finally { if (abort.current === a) setBusy(false); }
  }
  const make = () => work((signal) => designCover(story, cover?.design, signal), cover ? [cover.design, ...cover.earlier] : []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (current && stored) show(stored);
    // The same design with the story's present title, or drawn again if the picture has gone missing.
    else if (cover) void work(() => cover.design, cover.earlier);
    else if (auto) void make();
  }, []);
  useEffect(() => () => { abort.current?.abort(); started.current = false; if (shown.current) setUrl((u) => { URL.revokeObjectURL(u); return ""; }); }, []);

  return (
    <section aria-label="Cover" className="grid items-center gap-6 sm:grid-cols-[minmax(0,15rem)_1fr] sm:gap-9">
      <div className="mx-auto aspect-[4/5] w-full max-w-72 overflow-hidden rounded-lg bg-sand shadow-[0_20px_40px_-22px_rgb(43_39_36/.6)]" aria-busy={busy}>
        {url ? <img src={url} alt={`Cover of ${story.title}`} className={`h-full w-full object-cover transition-opacity duration-300 ${busy ? "opacity-50" : ""}`} />
          : <div className="grid h-full place-items-center p-6 text-center text-brown">{busy ? <div className="w-full"><div className="thread sewing text-terracotta" /></div> : "No cover yet"}</div>}
      </div>
      <div>
        <h2 className="font-serif text-3xl">{url ? "The cover" : "Give it a cover"}</h2>
        <p role="status" className="mt-2 text-brown">{busy ? "Sewing the cover…" : url ? "Made from what's in your story." : "Sewn from the things in your story, with its title on the front."}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {url && !busy && <a className="btn-quiet !min-h-14" href={url} download={fileName(story.title, "jpg")}>Download the cover</a>}
          <button type="button" className="btn-quiet !min-h-14" disabled={busy} onClick={() => void make()}>{url ? "Try a different cover" : error ? "Try again" : "Make a cover"}</button>
          {!!cover?.earlier.length && !busy && <button type="button" className="link" onClick={() => void work(() => cover.earlier[0], cover.earlier.slice(1))}>Go back to the last one</button>}
        </div>
        {error && <p role="alert" className="mt-4 font-medium text-rust">{error}{url && " Your cover hasn't changed."}</p>}
      </div>
    </section>
  );
}
