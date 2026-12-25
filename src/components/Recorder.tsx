"use client";
import { useEffect, useRef, useState } from "react";
import { LIMITS } from "@/lib/types";

export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const BARS = 40;

type Props = { recording: { blob: Blob; url: string; seconds: number } | null; onRecorded: (blob: Blob, seconds: number) => void; onClear: () => void; onBusy: (recording: boolean) => void };

export function Recorder({ recording, onRecorded, onClear, onBusy }: Props) {
  const [state, setState] = useState<"idle" | "asking" | "recording">("idle");
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>(() => Array(BARS).fill(0));
  const live = useRef<{ rec: MediaRecorder; end: () => void } | null>(null);
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; live.current?.end(); }; }, []);

  async function start() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return setError("This browser can't record sound. You can write your memory instead.");
    setState("asking");
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) {
      setState("idle");
      return setError((e as Error).name === "NotFoundError" ? "No microphone was found. You can write your memory instead." : "WEAVER needs your microphone to record. Allow it in your browser's settings, then try again.");
    }
    if (gone.current) return stream.getTracks().forEach((t) => t.stop());
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 48000 });
    const chunks: Blob[] = []; const began = performance.now();
    const ctx = new AudioContext(); const meter = ctx.createAnalyser(); meter.fftSize = 512; ctx.createMediaStreamSource(stream).connect(meter);
    const data = new Uint8Array(meter.fftSize);
    const tick = setInterval(() => {
      const s = (performance.now() - began) / 1000; setSeconds(s);
      meter.getByteTimeDomainData(data);
      const loud = Math.min(1, Math.sqrt(data.reduce((n, x) => n + ((x - 128) / 128) ** 2, 0) / data.length) * 5);
      setLevels((l) => [...l.slice(1), loud]);
      if (s >= LIMITS.recordSeconds && rec.state === "recording") rec.stop();
    }, 90);
    const end = () => { clearInterval(tick); stream.getTracks().forEach((t) => t.stop()); void ctx.close().catch(() => {}); live.current = null; };
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      const s = (performance.now() - began) / 1000; end(); onBusy(false);
      if (gone.current) return;
      setState("idle");
      if (s < 1 || !chunks.length) return setError("That was too short to hear. Try again, and tap stop when you've finished.");
      onRecorded(new Blob(chunks, { type: rec.mimeType }), s);
    };
    live.current = { rec, end };
    setSeconds(0); setLevels(Array(BARS).fill(0)); rec.start(1000); setState("recording"); onBusy(true);
  }

  if (recording) return (
    <div className="flex flex-col items-center gap-5 py-6">
      <p className="font-serif text-2xl">Your recording, {clock(recording.seconds)}</p>
      <audio controls src={recording.url} className="w-full max-w-md" aria-label="Your recording" />
      <button type="button" className="btn-quiet" onClick={onClear}>Record again</button>
    </div>
  );
  const on = state === "recording";
  return (
    <div className="flex flex-col items-center gap-5 py-4">
      <button type="button" onClick={on ? () => live.current?.rec.stop() : start} disabled={state === "asking"} aria-label={on ? "Stop recording" : "Start recording"}
        className={`relative grid h-28 w-28 place-items-center rounded-full text-cream transition-colors after:pointer-events-none after:absolute after:inset-2 after:rounded-full after:border-2 after:border-dashed after:border-cream/60 ${on ? "bg-ink" : "bg-terracotta hover:bg-rust"}`}>
        {on ? <span className="h-8 w-8 rounded-md bg-cream" /> : (
          <svg viewBox="0 0 24 24" className="h-11 w-11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>)}
      </button>
      <div className="flex h-12 w-full max-w-md items-center justify-between text-terracotta" aria-hidden>
        {levels.map((l, i) => <span key={i} className="w-[3px] rounded-full bg-current" style={{ height: `${10 + l * 90}%`, opacity: on ? 1 : 0.35 }} />)}
      </div>
      <p role="status" className="text-center">
        {on ? <><span className="font-serif text-3xl tabular-nums">{clock(seconds)}</span><br /><span className="text-brown">Take your time. Tap the square to stop.</span></>
          : <span className="text-brown">{state === "asking" ? "Allow the microphone to begin." : "Tap to record, up to five minutes. Any Indian language, or a mix."}</span>}
      </p>
      {error && <p role="alert" className="text-center font-medium text-rust">{error}</p>}
    </div>
  );
}
