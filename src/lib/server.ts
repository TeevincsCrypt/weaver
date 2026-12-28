import { SarvamAIClient, SarvamAIError } from "sarvamai";

/** An error whose message is safe and useful to show to the person using WEAVER. */
export class UserError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

let client: SarvamAIClient | undefined;
export function sarvam() {
  const apiSubscriptionKey = process.env.SARVAM_API_KEY;
  if (!apiSubscriptionKey) throw new UserError("WEAVER isn't connected to Sarvam yet: SARVAM_API_KEY is missing on the server.", 503);
  return (client ??= new SarvamAIClient({ apiSubscriptionKey, maxRetries: 0 }));
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retries only what a retry can fix: rate limits, server errors and dropped connections. */
export async function withRetry<T>(call: () => Promise<T>, attempts = 6): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await call(); }
    catch (e) {
      const status = e instanceof SarvamAIError ? e.statusCode : undefined;
      const temporary = e instanceof SarvamAIError && (status === undefined || status === 429 || status >= 500);
      if (!temporary || i >= attempts - 1) throw e;
      await sleep(900 * 1.7 ** i + Math.random() * 400);
    }
  }
}

export function explain(e: unknown, step: string): { message: string; status: number } {
  if (e instanceof UserError) return { message: e.message, status: e.status };
  console.error(`[weaver] ${step} failed:`, e instanceof SarvamAIError ? `${e.statusCode} ${JSON.stringify(e.body)}` : e);
  if (e instanceof SarvamAIError) {
    if (e.statusCode === 401 || e.statusCode === 403) return { message: "Sarvam didn't accept this app's API key.", status: 502 };
    if (e.statusCode === 402) return { message: "This app's Sarvam account is out of credits.", status: 502 };
    if (e.statusCode === 422 && step === "narration") return { message: "This Sarvam account can't use Bulbul v4 Pro, or it can't read this text.", status: 502 };
    if (e.statusCode === 429) return { message: "Sarvam is busy right now. Wait a few seconds and try again.", status: 429 };
  }
  return { message: `The ${step} didn't finish. Nothing you made is lost, so please try again.`, status: 502 };
}

export const fail = (e: unknown, step: string) => {
  const { message, status } = explain(e, step);
  return Response.json({ error: message }, { status });
};

// A light brake on accidental or abusive use of the app's credits. It is held
// in memory, so each server instance counts separately.
const hits = new Map<string, number[]>();
export function limit(req: Request, name: string, perHour: number) {
  const key = `${name}:${req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local"}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= perHour) throw new UserError("You've made a lot of stories this hour. Please come back in a little while.", 429);
  hits.set(key, [...recent, now]);
  if (hits.size > 5000) hits.clear();
}

// Sarvam limits how many requests can run at once, so a burst of stories waits its turn here instead of failing.
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(call: () => Promise<T>): Promise<T> {
  if (running >= 6) await new Promise<void>((go) => waiting.push(go)); else running++;
  try { return await call(); }
  finally { const next = waiting.shift(); if (next) next(); else running--; }
}

/** Asks Sarvam 105B for JSON that matches a schema. */
export async function askJson<T>(name: string, schema: Record<string, unknown>, system: string, user: string, temperature = 0.6): Promise<T> {
  for (let tries = 0; ; tries++) {
    try {
      const res = await withRetry(() => inTurn(() => sarvam().chat.completions({
        model: "sarvam-105b",
        // Reasoning is off: here it is slower and can use up the whole token budget.
        reasoning_effort: null as never,
        temperature: temperature + tries * 0.15,
        max_tokens: 2600,
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        response_format: { type: "json_schema", json_schema: { name, schema, strict: true } },
      }, { timeoutInSeconds: 25 })));
      const choice = res.choices[0];
      if (choice?.finish_reason !== "stop") throw new Error(`sarvam-105b stopped early: ${choice?.finish_reason}`);
      return JSON.parse(choice.message.content ?? "") as T;
    } catch (e) {
      // Now and then the model loops until it runs out of tokens. A slightly different draw fixes that.
      if (e instanceof SarvamAIError || e instanceof UserError || tries === 3) throw e;
    }
  }
}

/** Asks for plain writing. Translations need this: held to a JSON shape, the model spells the old language out in the new letters. */
export async function askText(system: string, user: string, temperature = 0.3): Promise<string> {
  for (let tries = 0; ; tries++) {
    const res = await withRetry(() => inTurn(() => sarvam().chat.completions({
      model: "sarvam-105b",
      reasoning_effort: null as never,
      temperature: temperature + tries * 0.15,
      max_tokens: 2600,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
    }, { timeoutInSeconds: 25 })));
    const choice = res.choices[0], answer = choice?.message.content?.trim();
    if (choice?.finish_reason === "stop" && answer) return answer;
    if (tries === 3) throw new Error(`sarvam-105b stopped early: ${choice?.finish_reason}`);
  }
}
