"use client";
// My memories: every story, its narration and its film, kept in this browser's own IndexedDB. Nothing here is sent anywhere.
import type { LanguageCode } from "./languages";
import type { CoverDesign } from "./cover";
import type { StyleId } from "./styles";
import type { Narration, SceneName, Story, Timeline } from "./types";

export type Reading = Timeline & { speaker: string; emotions: string[]; story: Story };
/** Fields added later must stay optional, so memories saved by an earlier version still open. */
export type Memory = {
  id: string;
  created: number;
  memory: string;
  story: Story;
  reading?: Reading;
  /** What the saved film shows. It can be older than the story or the reading. */
  film?: { story: Story; speaker: string };
  /** A small JPEG, as a data URL. */
  thumb?: string;
  cover?: SavedCover;
};
/** The picture itself is in `media`. `title` and `language` are what it shows; `earlier` are designs to go back to, newest first. */
export type SavedCover = { design: CoverDesign; title: string; language: LanguageCode; thumb: string; earlier: CoverDesign[] };
export type MediaKind = "audio" | "film" | "cover";
type Media = { type: string; bytes: ArrayBuffer };

const mediaKey = (id: string, kind: MediaKind) => `${id}/${kind}`;
export const sameStory = (a?: Story | null, b?: Story | null) => !!a && !!b && a.title === b.title && a.body === b.body && a.language === b.language;

let opening: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  return (opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open("weaver", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("memories", { keyPath: "id" }); r.result.createObjectStore("media"); };
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => db.close(); db.onclose = () => { opening = null; }; resolve(db); };
    r.onerror = () => reject(r.error);
  }).catch((e) => { opening = null; throw e; }));
}

/** Runs one all-or-nothing transaction. */
async function transact<T>(mode: IDBTransactionMode, work: (memories: IDBObjectStore, media: IDBObjectStore, done: (value: T) => void) => void): Promise<T | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(["memories", "media"], mode);
    let value: T | undefined;
    t.oncomplete = () => resolve(value);
    t.onabort = t.onerror = () => reject(t.error ?? new Error("The memory couldn't be saved."));
    work(t.objectStore("memories"), t.objectStore("media"), (v) => { value = v; });
  });
}

export async function addMemory(memory: string, story: Story): Promise<string> {
  const id = crypto.randomUUID();
  await transact("readwrite", (m) => m.add({ id, created: Date.now(), memory, story } satisfies Memory));
  // Asks the browser not to clear this when space runs low. It may say no.
  void navigator.storage?.persist?.().catch(() => false);
  return id;
}

/** Changes a saved memory, with its audio or film if given. Resolves to false if the memory has been deleted. */
export async function updateMemory(id: string, change: Partial<Memory>, file?: { kind: MediaKind; blob: Blob }): Promise<boolean> {
  const media: Media | undefined = file && { type: file.blob.type, bytes: await file.blob.arrayBuffer() };
  return !!(await transact<boolean>("readwrite", (m, files, done) => {
    const r = m.get(id);
    r.onsuccess = () => {
      if (!r.result) return;
      m.put({ ...r.result, ...change, id });
      if (file) files.put(media, mediaKey(id, file.kind));
      done(true);
    };
  }));
}

export async function listMemories(): Promise<Memory[]> {
  const all = await transact<Memory[]>("readonly", (m, _, done) => { const r = m.getAll(); r.onsuccess = () => done(r.result); });
  return (all ?? []).sort((a, b) => b.created - a.created);
}

export const getMemory = (id: string) => transact<Memory>("readonly", (m, _, done) => { const r = m.get(id); r.onsuccess = () => done(r.result); });

export async function getMedia(id: string, kind: MediaKind): Promise<Blob | undefined> {
  const f = await transact<Media>("readonly", (_, files, done) => { const r = files.get(mediaKey(id, kind)); r.onsuccess = () => done(r.result); });
  return f?.bytes?.byteLength ? new Blob([f.bytes], { type: f.type }) : undefined;
}

export async function deleteMemory(id: string) {
  await transact("readwrite", (m, files) => { m.delete(id); files.delete(IDBKeyRange.bound(`${id}/`, `${id}/\uffff`)); });
  if (readDraft()?.id === id) clearDraft();
}

export const readingOf = ({ duration, captions, scenes, speaker, emotions }: Narration, story: Story): Reading => ({ duration, captions, scenes, speaker, emotions, story });

/** Draws the story's first scene, finished, as a small picture for its card. */
export async function drawThumb(scene: SceneName): Promise<string | undefined> {
  try {
    const { H, SceneArt, W } = await import("./scenes");
    const make = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
    const full = make(W, H);
    new SceneArt(scene, make).draw(full.getContext("2d")!, 60);
    const small = make(480, 480);
    small.getContext("2d")!.drawImage(full, 0, 250, W, W, 0, 0, 480, 480);
    return small.toDataURL("image/jpeg", 0.85);
  } catch { return undefined; }
}

/** The story being worked on in this tab. */
export type Draft = { id?: string; text?: string; language?: LanguageCode; style?: StyleId; memory?: string; story?: Story | null; resume?: boolean };
const DRAFT = "weaver-draft";
export const readDraft = (): Draft | null => { try { return JSON.parse(sessionStorage.getItem(DRAFT) ?? "null"); } catch { return null; } };
export const writeDraft = (d: Draft) => { try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* The draft is a convenience; the page works without it. */ } };
export const clearDraft = () => { try { sessionStorage.removeItem(DRAFT); } catch { /* As above. */ } };
