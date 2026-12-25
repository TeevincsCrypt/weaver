"use client";
import { useRef, useState } from "react";

export function DemoFilm({ title }: { title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  return (
    <figure className="relative mx-auto w-full max-w-[19rem] md:max-w-[21rem]">
      <div className="relative aspect-[9/16] overflow-hidden rounded-[20px] bg-sand shadow-[0_24px_50px_-24px_rgb(43_39_36/.6)]">
        <video ref={video} className="h-full w-full" src="/demo/film.mp4" poster="/demo/poster.jpg" preload="none" playsInline controls={started} onPlay={() => setStarted(true)} aria-label={`Example film: ${title}`} />
        {!started && (
          <button className="absolute inset-0 grid place-items-center" onClick={() => void video.current?.play()} aria-label="Play the example film with sound">
            <span className="btn"><svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden><path d="M5 3l12 7-12 7z" fill="currentColor" /></svg>Watch a story</span>
          </button>
        )}
      </div>
    </figure>
  );
}
