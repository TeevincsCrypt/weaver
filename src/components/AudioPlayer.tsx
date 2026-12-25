"use client";
import { useRef, useState } from "react";
import { clock } from "./Recorder";

export function AudioPlayer({ src, duration, label }: { src: string; duration: number; label: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  return (
    <div className="flex items-center gap-4">
      <audio ref={audio} src={src} preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)} onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)} />
      <button type="button" aria-label={playing ? "Pause" : `Play ${label}`} onClick={() => (playing ? audio.current?.pause() : void audio.current?.play())}
        className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-terracotta text-cream hover:bg-rust">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden>{playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" /> : <path d="M7 4l13 8-13 8z" />}</svg>
      </button>
      <div className="min-w-0 flex-1">
        <input type="range" min={0} max={duration} step={0.1} value={Math.min(at, duration)} aria-label="Position in the narration" aria-valuetext={`${clock(at)} of ${clock(duration)}`} style={{ "--at": `${(at / duration) * 100}%` } as React.CSSProperties}
          onChange={(e) => { const t = Number(e.target.value); if (audio.current) audio.current.currentTime = t; setAt(t); }} />
        <div className="flex justify-between text-base tabular-nums text-brown"><span>{clock(at)}</span><span>{clock(duration)}</span></div>
      </div>
    </div>
  );
}
