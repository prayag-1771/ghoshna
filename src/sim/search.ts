/** Tries every instruction on the same crowd and keeps the simplest one that works. */
import type { Built } from "./place.ts";
import { instructions, speechFor, type Instruction } from "./instructions.ts";
import { LASTS, Run, SPOKEN, type Outcome, type Speech } from "./run.ts";
import type { Situation } from "./situation.ts";

/** People may listen badly or well. An announcement has to work both ways. */
export const FEW = 0.35;
export const MANY = 0.7;

export interface Score {
  /** The worst of its runs. */
  crushed: number;
  inside: number;
  runs: number;
}

export const worst = (outcomes: Pick<Outcome, "crushed" | "inside">[]): Score => ({
  crushed: Math.max(...outcomes.map((o) => o.crushed)),
  inside: Math.max(...outcomes.map((o) => o.inside)),
  runs: outcomes.length,
});

/** Lower is better. Nobody left inside a fire counts as much as nobody crushed. */
export const cost = (s: Pick<Score, "crushed" | "inside">, parts = 0) => s.crushed + s.inside + parts * 2;

/** Starts once per seed; every announcement carries on from a copy of that moment. */
export function starter(built: Built, situation: Situation) {
  const starts = new Map<string, Run>();
  return (speech: Speech | null, obey: number, seed: number, seconds = LASTS, at = SPOKEN, enough = Infinity) => {
    const key = `${seed}:${seconds}:${at}`;
    if (!starts.has(key)) starts.set(key, new Run(built, situation, seed, seconds).until(at));
    const one = starts.get(key)!.copy();
    if (speech) one.say(speech, obey);
    return one.until(seconds, enough).outcome();
  };
}

export interface Found {
  instruction: Instruction;
  score: Score;
}

/** The whole search on one core. The website spreads the same steps over workers. */
export function search(built: Built, situation: Situation, at = SPOKEN, speak: (instruction: Instruction) => Speech | null = speechFor) {
  const all = instructions(built.place, situation);
  const go = starter(built, situation);
  const first = all.map((instruction) => ({ instruction, score: worst([go(speak(instruction), 0.5, 1, at + 80, at)]) }));
  const short = shortlist(first);
  const checked = short.map(({ instruction }) => ({
    instruction,
    score: worst([1, 2].flatMap((seed) => [FEW, MANY].map((obey) => go(speak(instruction), obey, seed, LASTS, at)))),
  }));
  return { first, checked: rank(checked), tried: all.length };
}

export const rank = (list: Found[]) =>
  [...list].sort((a, b) => cost(a.score, a.instruction.parts.length) - cost(b.score, b.instruction.parts.length));

/** The best few of the quick round, always with silence next to them. */
export function shortlist(first: Found[], keep = 6) {
  const best = rank(first.filter((f) => f.instruction.parts.length)).slice(0, keep);
  return [...best, ...first.filter((f) => !f.instruction.parts.length)];
}
