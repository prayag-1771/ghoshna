/** Runs simulations away from the page, so that the page never freezes. */
import { build, type Built, type Place } from "./place.ts";
import { Run, SPOKEN, type Outcome, type Speech } from "./run.ts";
import { starter } from "./search.ts";
import { SITUATIONS } from "./situation.ts";

export interface Job {
  place: Place;
  blocked?: string[];
  situation: string;
  speech: Speech | null;
  obey: number;
  seed: number;
  seconds?: number;
  /** Second at which the announcement starts. */
  at?: number;
  /** Seconds between two recorded pictures. Without it nothing is recorded. */
  record?: number;
}

export type Answer = { id: number; outcome: Outcome } | { id: number; error: string };

let key = "";
let built: Built;
let go = new Map<string, ReturnType<typeof starter>>();

function answer({ place, blocked, situation, speech, obey, seed, seconds, at = SPOKEN, record }: Job): Outcome {
  const now = JSON.stringify([place, blocked]);
  if (now !== key) {
    key = now;
    built = build(place, blocked);
    go = new Map();
  }
  const happening = SITUATIONS[situation];
  if (record) {
    const one = new Run(built, happening, seed, seconds, record).until(at);
    if (speech) one.say(speech, obey);
    return one.until(one.seconds).outcome();
  }
  if (!go.has(situation)) go.set(situation, starter(built, happening));
  return go.get(situation)!(speech, obey, seed, seconds, at);
}

self.onmessage = ({ data: { id, job } }: MessageEvent<{ id: number; job: Job }>) => {
  try {
    const outcome = answer(job);
    const r = outcome.recording;
    self.postMessage({ id, outcome } satisfies Answer, { transfer: r ? [r.xy.buffer, r.tight.buffer, r.mood.buffer] : [] });
  } catch (error) {
    self.postMessage({ id, error: String(error) } satisfies Answer);
  }
};
