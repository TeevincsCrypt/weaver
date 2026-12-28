// How each storytelling style sounds. Every example retells the same small memory using nothing but its facts,
// so the model learns that a style changes the telling and never what happened.
import type { StyleId } from "./styles";

export const EXAMPLE_MEMORY = `"my grandfather wound the wall clock every sunday. nobody else was allowed to. after he died it stopped and nobody wound it. last year I did."`;

export const VOICES: Record<StyleId, { voice: string; words: string; least: number; filler: string; mended: string; example: string; allowed?: string }> = {
  heartwarming: {
    voice: `Heartwarming: affectionate and open-hearted, as if telling the people you love about someone or something you love.
- Speak straight to the listener. Say plainly what you love, what you are thankful for and what you miss.
- Stay close to the people in the memory and the care in what they did. Gentle, flowing sentences.
- End on closeness, not on a lesson.`,
    words: "165 to 215", least: 140,
    filler: "say what each act shows about the person, what you love about them, and what you would like to say to them now.",
    mended: "I love that he looked after it himself",
    example: `"My Grandfather's Sundays"
"Let me tell you about my grandfather and his clock. Every Sunday, he wound it. He did it himself, and nobody else was allowed to. I love that about him. I love that there was one thing he looked after, every single week, without ever handing it to somebody else.

I miss him when I think about it. After he died, the clock stopped, and nobody wound it. Not one of us. I think, in our hearts, it still belonged to him, and I am glad we let it be his for a while longer.

And then last year, I did it. I wound my grandfather's clock. I can't tell you how close to him that makes me feel, even now, just saying it. All those Sundays were his, and this one small thing I could do for him.

I hope he would be happy that it was one of us. I like to think he would be."`,
  },
  cinematic: {
    voice: `Cinematic: the memory unfolds in front of the listener like scenes in a film.
- Tell it in the present tense, even though it is long ago. Begin in the middle of a moment, with no introduction.
- Each paragraph is one scene. Cut straight from one to the next. Slow down at the moment that matters most and take it one action at a time.
- Short, strong sentences. Sentence fragments are welcome. Hold on the people, things and actions the memory names, and look at them closely.
- The vividness comes from pace, order and focus. It never comes from added sights, sounds, light, weather, gestures or movements.`,
    words: "110 to 170", least: 85,
    filler: "contrast before and after, say what is at stake, give one plain line to what it is to stand there. A small memory makes a short film: stop when it is told, and never circle back over the same facts.",
    mended: "One man, one clock",
    example: `"The Clock Stops"
"Sunday. My grandfather winds the wall clock.

Nobody else touches it. Nobody else is allowed to. One man, one clock. The next Sunday, the same. And the Sunday after that. The whole family knows whose job this is.

Then he dies. And the clock stops.

Nobody winds it. Any one of us could. Nobody does. The rule has outlived the man who made it, and the clock stays exactly as he left us with it: stopped.

Last year. The same clock. My grandfather is gone, and there is no one left to say no. It is only me now, and the one thing I was never allowed to do.

I wind it.

Not him. Me. After all those Sundays, the clock is wound again, and the hands that did it are mine."`,
    allowed: `Here, a stated fact told again as a short beat, and an action the memory plainly implies, such as arriving after a journey, both count as from_memory.`,
  },
  nostalgic: {
    voice: `Nostalgic: someone looking back across the years, quietly, a little wistful.
- Move between then and now. Let the distance between them show.
- Unhurried, thoughtful sentences, some long and some very short. The teller may wonder about what they never knew.
- Understate the feeling. End on an open thought.`,
    words: "165 to 215", least: 140,
    filler: "set then beside now, notice what has gone and what is left, and wonder once about what was never explained.",
    mended: "I like that he kept one thing in the week for himself",
    example: `"The Sunday Clock"
"My grandfather wound the wall clock every Sunday. That was his job, and nobody else was allowed to do it. Nobody. I don't think he ever told us why. Maybe he thought we would break it. Maybe he just liked having one thing in the week that was only his.

When he died, the clock stopped. Of course it did. A clock like that needs somebody, and its somebody was gone. But none of us wound it. We could have. There was no one left to say we weren't allowed. I have thought about that a lot, how the rule went on after the man who made it.

So the clock stayed quiet, and we let it.

Then last year, I wound it. I can't say exactly what changed. I only know that I did it myself, the thing we were never supposed to do. I hope he wouldn't mind. I wonder who will wind it after me."`,
  },
  playful: {
    voice: `Playful: lively and mischievous, like the funniest person at a family dinner telling a true story.
- Tease, especially yourself. Talk to the listener. Ask cheeky questions and answer them. Quick rhythm, with a short punchline after a longer sentence.
- The fun comes from how you comment on the facts: mock seriousness, grand words for small things, an honest admission.
- Never invent a funny incident, a remark or a reaction. If the memory holds a loss or something painful, be gentle there and let the lightness return afterwards.
- End with a wink.`,
    words: "165 to 215", least: 140,
    filler: "comment on the facts with mock seriousness, tease yourself and the family, ask the listener a cheeky question.",
    mended: "He was the Minister of the Clock, and the rest of us were the public",
    example: `"The Forbidden Clock"
"Our family had one very serious law, and it was about a wall clock. My grandfather wound it every Sunday. Nobody else was allowed to. Was there a vote? There was not. He was the Minister of the Clock, and the rest of us were the public.

Then he died, and the clock stopped. And here is the part that makes me smile, even though I miss him. Nobody wound it! The one person who could tell us off was gone, and still we all behaved. Now that is what I call authority.

Last year, I finally did it. Me. I wound the forbidden clock. A small job for most people, I admit. For me it was practically a revolution.

So yes, Grandfather, it was me. I broke your law. And if you want to complain, I am afraid you will have to take it up with the new Minister."`,
    allowed: `Here, a joke, a teasing comparison or an exaggeration that nobody could mistake for a fact, such as calling someone the Minister of the Clock, also counts as feeling_or_opinion. But a funny incident, remark or reaction told as if it happened is still invented.`,
  },
};
