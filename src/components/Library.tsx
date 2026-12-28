"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { languageOf } from "@/lib/languages";
import { styleOf } from "@/lib/styles";
import { clearDraft, listMemories, type Memory } from "@/lib/library";

export const madeOn = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
export const storyFont = (code: string) => ({ fontFamily: `"${languageOf(code)?.font}", "Tiro Devanagari Hindi", serif` });

export function Library() {
  const [memories, setMemories] = useState<Memory[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => { listMemories().then(setMemories, () => setFailed(true)); }, []);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6 pt-4">
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">My memories</h1>
        {!!memories?.length && <Link href="/create" onClick={clearDraft} className="btn w-full sm:w-auto">Create a story</Link>}
      </div>

      {failed && <p role="alert" className="mt-8 text-lg text-rust">This browser isn't letting WEAVER open your saved memories. If you're in a private window, try a normal one.</p>}

      {memories?.length === 0 && (
        <section className="patch mt-8 px-7 py-14 text-center sm:py-20">
          <svg viewBox="8 16 48 34" className="mx-auto h-14 w-20" aria-hidden><path d="M12 22 L22 44 L32 24 L42 44 L52 22" fill="none" stroke="#dccaac" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6 6" /></svg>
          <h2 className="mt-7 font-serif text-3xl">Nothing stitched yet</h2>
          <p className="mx-auto mt-3 max-w-md text-lg text-brown">Tell WEAVER one small thing you remember. The story, its narration and its film will be kept here.</p>
          <Link href="/create" onClick={clearDraft} className="btn relative z-10 mt-8">Create a story</Link>
        </section>
      )}

      {!!memories?.length && (
        <>
          <ul className="mt-10 grid gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {memories.map((m) => <li key={m.id}><Card m={m} /></li>)}
          </ul>
          <p className="mt-14 max-w-2xl border-t-2 border-dashed border-sand pt-5 text-brown">Your memories are kept only in this browser, on this device. Clearing its data deletes them, and some browsers clear it after a while without a visit. Download the films you'd hate to lose.</p>
        </>
      )}
    </>
  );
}

function Card({ m }: { m: Memory }) {
  return (
    <Link href={`/memories/${m.id}`} className="patch group flex h-full flex-col p-5 transition-transform duration-200 hover:-translate-y-1">
      <span className="block aspect-[4/5] overflow-hidden rounded-md bg-ivory">
        {m.cover?.thumb ?? m.thumb
          ? <img src={m.cover?.thumb ?? m.thumb} alt="" className="h-full w-full object-cover" />
          : <span className="grid h-full place-items-center p-8 text-center font-serif text-2xl leading-relaxed text-brown" lang={m.story.language} style={storyFont(m.story.language)}><span className="line-clamp-5">{m.story.body}</span></span>}
      </span>
      <span lang={m.story.language} style={storyFont(m.story.language)} className="mt-4 line-clamp-3 px-1 text-2xl leading-snug">{m.story.title}</span>
      <span className="mt-1.5 px-1 text-base text-brown">{madeOn(m.created)} · {languageOf(m.story.language)?.name}{styleOf(m.story.style) && ` · ${styleOf(m.story.style)!.name}`}</span>
      <span className="mt-auto px-1 pb-1 pt-3 font-semibold text-terracotta group-hover:underline">{m.film ? "Watch" : m.reading ? "Listen" : "Read"}</span>
    </Link>
  );
}
