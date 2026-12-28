# WEAVER

**Every memory deserves to be heard.**

WEAVER turns an ordinary memory into a short story you can read, hear and watch in your own Indian language. Say it or type it, and you get a narrated story and a captioned film to send to your family.

Built for the Sarvam AI Year-End Hackathon 2026. Main track: **Beta Testers (Bulbul v4 Pro)**. It also fits *Call Family More*.

![The WEAVER home page](docs/home.jpg)

- **Live app:** https://tryweaver.vercel.app
- **Demo video:** _add the demo link_
- **Example film made with WEAVER:** [public/demo/film.mp4](public/demo/film.mp4)

## The problem

Families run on small stories: the scooter, the last mango, the radio that no longer works. Most are told once, in a mix of languages, and never written down. Writing is work, recording feels awkward, and a voice note gets buried in a chat.

## What WEAVER does

1. **Remember.** Record up to five minutes, or type. Mixing languages is fine.
2. **Read.** Choose how it should be told: heartwarming, cinematic, nostalgic or playful. The memory comes back as a short story. Edit any word, or fix what was misheard and have it written again.
3. **Listen.** Choose one of 11 languages and a voice. Bulbul v4 Pro performs it, including its sad and happy moments.
4. **Watch.** Get a real 720×1280 MP4 with the narration, synchronised captions, a title and an ending.

![Recording, reading, listening and watching on a phone](docs/phone.jpg)

5. **Give it a cover.** Every narrated story gets cover art made from the things in it. Download it, or ask for a different one.
6. **Keep.** Every story is saved in **My memories**, where you can read, replay, download, finish or delete it.

The pictures are cloth appliqué that sews itself together in running stitch, after *kantha*, the embroidery that turned old saris into quilts and often told a family's stories.

## How it uses Sarvam

| Product | Model | Used for |
| --- | --- | --- |
| Saaras | `saaras:v4` | Transcribes recordings (code-mixed, language detected). It also listens to the finished narration to get word timings for the captions. |
| Sarvam 105B | `sarvam-105b` | Cleans up the memory, writes the story, checks it against the memory, retells it in other languages, directs the emotion and picture for each passage, and chooses what goes on the cover. |
| Bulbul v4 Pro | `bulbul:v4-pro` | Every narration. There is no fallback to another model. |

**Content Studio** offers dubbing, voice cloning, speech and transcription, but no API that renders a video from a story. WEAVER therefore draws and encodes its own films.

### Keeping stories true

A family notices when a story says something that didn't happen. Sarvam 105B is better at spotting an invented detail than at avoiding one, so WEAVER uses that:

1. Write three drafts at once, in the style the person chose.
2. Sort every sentence of each draft: from the memory, a feeling, a guess, or invented. Code also checks that no fact was left out.
3. Keep the best draft and look at it again from the other side, listing every detail the memory never gave.
4. Rewrite what was invented and check again. Whatever is still flagged comes out, unless a real fact would go with it.
5. Check on its own that nobody is made to sound dead or gone when the memory doesn't say so.

A style changes the voice, rhythm and structure (`voices.ts`), never the facts. A short memory gives a shorter story.

It isn't perfect, which is why the story can be edited before anything is narrated.

### What we learned about Bulbul v4 Pro

Tested on 25 December 2026 by transcribing the audio it returned:

- `<happy>`, `<sad>`, `<angry>`, `<whisper>`, `[LAUGH]`, `[SIGH]` and `[CRY]` are performed. We checked the five that WEAVER uses in all 11 languages.
- Many other tags, such as `<warm>`, `<nostalgic>` and `[PAUSE]`, are **read aloud** ("less than warm greater than"), and the `warnings` field stays empty.
- There are no Malayalam or Odia voices yet, so WEAVER offers neighbouring voices and says so.
- Requests are limited to 500 characters, and only a few can run at once. WEAVER narrates in short passages, two at a time.

## Architecture

```
Browser                              Next.js server                   Sarvam
record → 16 kHz WAV pieces (<30 s) → /api/transcribe ───────────────→ Saaras v4
memory ────────────────────────────→ /api/story ────────────────────→ Sarvam 105B
story + voice ─────────────────────→ /api/narrate ──────────────────→ 105B, Bulbul v4 Pro, Saaras v4
story + narration ─────────────────→ /api/video: canvas frames → ffmpeg → MP4
story → cover drawn in the browser ← /api/cover ─────────────────────→ Sarvam 105B
```

- Next.js 16, React 19, TypeScript and Tailwind CSS 4.
- `src/lib/scenes.ts` holds the illustrations, `film.ts` composes each frame, and `render.ts` encodes it.
- Long jobs stream their progress. The film follows in the same response, so there is no storage to manage.
- Nothing is kept on the server. Temporary files are deleted after each film.
- **Covers** are drawn by WEAVER, not by an image model. Sarvam 105B lists the things a story names, and `art.ts` keeps only those whose words really appear in it. `cover.ts` then sews them together from the 40 cloth objects in `motifs.ts`.
- **My memories** (`src/lib/library.ts`) keeps stories, narrations, films and covers in the browser's IndexedDB. They are private to that browser and need no account, but they don't follow you to another device, and clearing the browser's data deletes them.
- The API key is only ever read on the server.

## Run it

You need Node.js 20.9 or later, and a Sarvam API key with access to Bulbul v4 Pro.

```bash
npm install
cp .env.example .env   # then paste your key after SARVAM_API_KEY=
npm run dev
```

Open http://localhost:3000. Recording needs `localhost` or HTTPS.

| Variable | Required | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | Your Sarvam API key |
| `FFMPEG_PATH` | No | Use your own ffmpeg instead of the bundled one |

`node sarvam.mjs` makes one small chat call, to check that your key works.

### Deploy

On Vercel, import the repository and add `SARVAM_API_KEY` as an environment variable. Rendering a film is CPU work that can take a minute or two, so the function needs its full 300 seconds (`maxDuration` is already set). The built-in hourly limits are light and per server instance; add stronger ones before sharing the app widely.

## Fonts

Tiro and Noto Serif for the stories, Mukta for the interface. All are under the SIL Open Font License.
