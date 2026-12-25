import Link from "next/link";
import { DemoFilm } from "@/components/DemoFilm";
import { Logo } from "@/components/Logo";
import { LANGUAGES } from "@/lib/languages";
import demo from "@/lib/demo.json";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="py-5"><Logo /></header>

      <main>
        <section className="grid items-center gap-10 pb-16 pt-4 md:grid-cols-[1.15fr_.85fr] md:gap-14 md:pb-24 md:pt-8">
          <div>
            <h1 className="font-serif text-[2.9rem] leading-[1.06] sm:text-6xl lg:text-7xl">Every memory deserves to be heard.</h1>
            <p className="mt-6 max-w-[34rem] text-xl leading-relaxed text-brown">
              Tell WEAVER about something you remember. It becomes a short story, read aloud in your language, and a little film your family can keep.
            </p>
            <Link href="/create" className="btn mt-9">Create a story</Link>
          </div>
          <DemoFilm title={demo.title} />
        </section>

        <section className="patch grid gap-8 p-8 sm:p-12 md:grid-cols-2 md:gap-14" aria-labelledby="from">
          <div>
            <h2 id="from" className="font-serif text-3xl">The film above began as this</h2>
            <p className="mt-2 text-brown">A sample memory we wrote to try WEAVER, typed the way someone might say it.</p>
          </div>
          <blockquote className="font-serif text-xl leading-relaxed">“{demo.memory}”</blockquote>
        </section>

        <section className="py-16 md:py-24" aria-labelledby="how">
          <h2 id="how" className="font-serif text-4xl">How a memory becomes a film</h2>
          <ol className="mt-10 grid gap-10 md:grid-cols-4 md:gap-8">
            {[
              ["Remember", "Record a voice note or type it. Mix languages if that's how you talk."],
              ["Read", "See it written as a story. Change any word that isn't quite right."],
              ["Listen", "Pick a language and a voice, and hear it told with feeling."],
              ["Watch", "Get a captioned film of your story to download and send."],
            ].map(([name, what]) => (
              <li key={name}>
                <div className="thread text-terracotta" aria-hidden />
                <h3 className="mt-5 font-serif text-2xl">{name}</h3>
                <p className="mt-1.5 text-brown">{what}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-t-2 border-dashed border-sand py-14 text-center">
          <h2 className="font-serif text-3xl">Told in the language it happened in</h2>
          <p className="mx-auto mt-6 flex max-w-3xl flex-wrap justify-center gap-x-7 gap-y-3 text-2xl text-brown">
            {LANGUAGES.map((l) => <span key={l.code} lang={l.code} style={{ fontFamily: `"${l.font}", serif` }}>{l.native}</span>)}
          </p>
          <Link href="/create" className="btn mt-11">Create a story</Link>
        </section>
      </main>
      <footer className="pb-10 pt-4 text-center text-base text-brown">Transcribed, written and narrated with Sarvam AI: Saaras, Sarvam 105B and Bulbul v4 Pro.</footer>
    </div>
  );
}
