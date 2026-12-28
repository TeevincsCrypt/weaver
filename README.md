# WEAVER

**Every memory deserves to be heard.**

WEAVER turns an ordinary memory into a short story that you can read, hear and watch in your own Indian language. Say it or type it, and you get a narrated story and a captioned film to share with your family.

**[Try WEAVER](https://tryweaver.vercel.app)** · [Watch a film it made](public/demo/film.mp4)

![The WEAVER home page](docs/home.jpg)

Built for the **Sarvam AI Year-End Hackathon 2026**. Main track: **Beta Testers (Bulbul v4 Pro)**. It also fits *Call Family More*.

<!-- Demo video: add the link next to "Try WEAVER" above once it is recorded. -->

## Why we built it

Families run on small stories: the scooter, the last mango, the radio that no longer works. Most are told once, in a mix of languages, and never written down. Writing is work, recording feels awkward, and a voice note gets buried in a chat.

WEAVER does the work in between. You only have to remember.

## How it works

1. **Remember.** Speak for up to five minutes, or type. Mixing languages is fine.
2. **Choose a style.** Heartwarming, cinematic, nostalgic or playful.
3. **Read.** Your memory comes back as a short story. Change any word you like.
4. **Listen.** Pick one of 11 languages and a voice, and Bulbul v4 Pro reads it aloud with feeling.
5. **Watch.** Turn it into a vertical film with captions, ready to download and send.

Every narrated story also gets its own **cover**, and everything is saved in **My memories**, so you can come back to it later.

![Choosing a style, reading the story, its cover, the film, and My memories](docs/phone.jpg)

**Languages:** English, Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Odia.

The pictures look like cloth being sewn together. They are inspired by *kantha*, the embroidery that turned old saris into quilts and often told a family's stories.

## What Sarvam does in WEAVER

| Sarvam model | What it does here |
| --- | --- |
| **Saaras v4** (`saaras:v4`) | Turns your recording into text, even when you mix languages. It also times the captions to the narration. |
| **Sarvam 105B** (`sarvam-105b`) | Writes the story, checks it against your memory, retells it in other languages, and chooses the emotion, pictures and cover. |
| **Bulbul v4 Pro** (`bulbul:v4-pro`) | Reads every story aloud. WEAVER never swaps in another voice model. |

WEAVER draws the films and covers itself, with its own illustrations. They don't come from an image or video model.

## Keeping stories true

A family notices when a story says something that didn't happen. So before you see a story, WEAVER:

1. **Writes three drafts** in the style you chose.
2. **Checks every sentence** against your memory, and looks for facts that were left out.
3. **Fixes the best draft**, rewriting or removing what was made up.
4. **Checks that nobody is made to sound dead or gone** when you never said so.

A style changes how a story is told, not what happened. This isn't perfect: small invented details still get through sometimes, so please read your story before it is narrated.

## Good to know

- **Your memories stay in your browser.** There are no accounts. Stories, audio, films and covers don't follow you to another device, and clearing your browser's data deletes them.
- **WEAVER keeps no copy on its server.** Your words and recordings are sent to Sarvam to be processed, and temporary files are deleted after each film.
- **Short memories make short stories.** WEAVER would rather stop early than pad.
- **Malayalam and Odia have no Bulbul v4 Pro voices of their own yet.** WEAVER offers voices from neighbouring languages, and says so.

## Run it yourself

You need [Node.js](https://nodejs.org) 20.9 or later, and a [Sarvam API key](https://dashboard.sarvam.ai) with access to Bulbul v4 Pro.

```bash
git clone https://github.com/TeevincsCrypt/weaver.git
cd weaver
npm install
cp .env.example .env
```

Open `.env`, paste your key after `SARVAM_API_KEY=`, then start the app:

```bash
npm run dev
```

Go to http://localhost:3000. To check your key on its own, run `node sarvam.mjs`, which makes one small request.

| Setting | Needed? | What it's for |
| --- | --- | --- |
| `SARVAM_API_KEY` | Yes | Your Sarvam key. It is only read on the server, so never commit it. |
| `FFMPEG_PATH` | No | Uses your own ffmpeg instead of the bundled one. |

**To deploy on Vercel,** import the repository and add `SARVAM_API_KEY` as an environment variable. Making a film can take a minute or two, so the server needs to allow requests of up to 300 seconds. The built-in hourly limits are light, so add stronger ones before sharing your copy widely.

## For developers

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, canvas and ffmpeg.

| Step | Route | What happens |
| --- | --- | --- |
| Remember | `/api/transcribe` | Recording → Saaras v4 → text |
| Read | `/api/story` | Memory and style → Sarvam 105B → checked story |
| Listen | `/api/narrate` | Story → 105B adds emotion → Bulbul v4 Pro → Saaras v4 times the captions |
| Cover | `/api/cover` | Story → 105B picks what belongs on it → drawn in the browser |
| Watch | `/api/video` | Story and narration → canvas frames → ffmpeg → MP4 |

Where to look in `src/lib`:

- **Stories:** `story.ts` writes and checks them, and `voices.ts` defines the four styles.
- **Narration:** `narration.ts`
- **Films:** `scenes.ts` has the illustrations, `film.ts` lays out each frame, and `render.ts` makes the video.
- **Covers:** `art.ts` chooses the objects, `motifs.ts` holds the 40 drawings, and `cover.ts` puts them together.
- **My memories:** `library.ts` saves everything in the browser with IndexedDB.

<details>
<summary><strong>What we learned about Bulbul v4 Pro</strong></summary>

We tested it on 25 December 2026 by transcribing the audio it returned.

- **These are performed:** `<happy>`, `<sad>`, `<angry>`, `<whisper>`, `[LAUGH]`, `[SIGH]` and `[CRY]`. We checked the five that WEAVER uses in all 11 languages.
- **Many others are read aloud:** `<warm>`, `<nostalgic>` and `[PAUSE]` come out as words ("less than warm greater than"), and the `warnings` field stays empty.
- **Limits:** a request can hold 500 characters, and only a few can run at once. WEAVER narrates in short passages, two at a time.

</details>

## Credits

Fonts: Tiro and Noto Serif for the stories, Mukta for the interface, all under the SIL Open Font License.
