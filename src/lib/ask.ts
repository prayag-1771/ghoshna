/** Questions to our own server. It holds the key, and it can say no. */
import type { Place } from "../sim/place.ts";
import { SITUATIONS } from "../sim/situation.ts";
import type { Heard, Listener, Problem, Report, Understood } from "../voice/types.ts";

/** In a big crowd the network can be there but jammed, and then a request hangs instead of failing. Recordings take longer to send. */
const patience = (body: RequestInit["body"]) => (typeof body === "string" ? 12_000 : 30_000);

async function ask<T>(path: string, init: RequestInit, read: (answer: Response) => Promise<unknown> = (answer) => answer.json()): Promise<T> {
  const wait = new AbortController();
  const timer = setTimeout(() => wait.abort(), patience(init.body));
  init.signal?.addEventListener("abort", () => wait.abort());
  let problem: string;
  try {
    const answer = await fetch(path, { method: "POST", ...init, signal: wait.signal });
    if (answer.ok) return (await read(answer)) as T;
    problem = ((await answer.json().catch(() => null)) as Problem | null)?.error ?? "The server did not answer. Please try again.";
  } catch (error) {
    if (init.signal?.aborted) throw error; // Something newer was asked.
    problem = `${wait.signal.aborted ? "The internet is too slow here right now." : "There is no internet connection."} The ready lines still work without it.`;
  } finally {
    clearTimeout(timer);
  }
  throw new Error(problem);
}

const json = (body: unknown, signal?: AbortSignal): RequestInit => ({
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
  signal,
});

export const listenersOf = (place: Place): Listener[] =>
  place.areas.map(({ id, where, doing, options }) => ({ id, where, doing, options: Object.fromEntries(options.map((o) => [o.id, o.text])) }));

/** The same words in the same place mean the same thing, so they are only sent once. */
const known = new Map<string, Understood>();

export async function understand(text: string, situation: string, place: Place, signal?: AbortSignal) {
  const key = JSON.stringify([text, situation, place.kind]);
  const before = known.get(key);
  if (before) return before;
  const answer = await ask<Understood>("/api/understand", json({ text, situation: SITUATIONS[situation].text, listeners: listenersOf(place) }, signal));
  known.set(key, answer);
  return answer;
}

export const hear = (audio: Blob) => ask<Heard>("/api/hear", { body: audio, headers: { "content-type": audio.type } });

export function report(what: string | Blob, gates: { id: string; name: string }[]) {
  if (typeof what === "string") return ask<Report>("/api/report", json({ text: what, gates }));
  const form = new FormData();
  form.append("audio", what);
  form.append("gates", JSON.stringify(gates));
  return ask<Report>("/api/report", { body: form });
}

/** Any sentence as speech. Returns an address the browser can play. */
export async function say(text: string, code: string) {
  return URL.createObjectURL(await ask<Blob>("/api/say", json({ text, language: code }), (answer) => answer.blob()));
}
