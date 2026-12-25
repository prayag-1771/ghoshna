/** Checks one announcement, and searches for a better one, with the workers. */
import { instructions, speechFor, type Instruction } from "./instructions.ts";
import type { Place } from "./place.ts";
import { pool } from "./pool.ts";
import { roomIn } from "./room.ts";
import type { Outcome, Speech } from "./run.ts";
import { cost, FEW, FIRST, MANY, shortlist, worst, type Found, type Score } from "./search.ts";
import { SITUATIONS } from "./situation.ts";

export interface Scene {
  place: Place;
  situation: string;
  blocked?: string[];
  /** Second at which the announcement starts. */
  at?: number;
}

export interface Checked {
  speech: Speech | null;
  score: Score;
  /** Runs with few and many people listening. */
  range: [number, number];
  /** One of the worst runs, recorded so that it can be watched. */
  shown: Outcome;
}

const SEEDS = [1, 2];

/** Few and many people listen, twice each, starting with the same as in the first round. Silence sounds the same to everyone. */
const ways = (speech: Speech | null) => SEEDS.flatMap((seed) => (speech ? [FEW, MANY] : [MANY]).map((obey) => ({ seed, obey })));

/** Runs all of them. The worst one counts, and that is the one that gets shown. */
export async function check(scene: Scene, speech: Speech | null, signal?: AbortSignal): Promise<Checked> {
  const outcomes = await Promise.all(ways(speech).map((way) => pool().run({ ...scene, speech, ...way, record: 0.5 }, { first: true, signal })));
  return summary(speech, outcomes);
}

const toll = (o: Outcome) => o.crushed + o.inside;
const summary = (speech: Speech | null, outcomes: Outcome[], shown = outcomes.reduce((a, b) => (toll(b) > toll(a) ? b : a))): Checked => ({
  speech,
  score: worst(outcomes),
  range: [Math.min(...outcomes.map((o) => o.crushed)), Math.max(...outcomes.map((o) => o.crushed))],
  shown,
});

export interface Tried {
  instruction: Instruction;
  outcome: Outcome;
}

/** How each instruction is spoken: which part of the crowd really does what, and how long it takes to say. */
export type Speak = (instruction: Instruction) => Speech | null;

/**
 * Everything once, with few people listening, because that is where most announcements fail. Then the best few again:
 * with many listening, and both with another crowd. Compared with trying everything four times in bench/strategy.ts.
 */
export async function find(
  scene: Scene,
  tell: (tried: Tried) => void,
  speak: Speak = speechFor,
  signal?: AbortSignal,
  /** Somebody is watching: this gets the best few before they are tried again, and the runs are recorded. */
  onShort?: (short: Found[]) => void,
) {
  const record = onShort ? 2 : 0;
  const all = instructions(scene.place, SITUATIONS[scene.situation]);
  const first: (Found & { outcome: Outcome })[] = [];
  await Promise.all(
    all.map(async (instruction) => {
      const outcome = await pool().run({ ...scene, speech: speak(instruction), ...FIRST, record }, { signal });
      first.push({ instruction, outcome, score: worst([outcome]) });
      tell({ instruction, outcome });
    }),
  );
  // Silence has been checked before the search begins.
  const short = shortlist(first).filter((f) => f.instruction.parts.length);
  onShort?.(short);
  const checked = await Promise.all(
    short.map(async ({ instruction, outcome }) => {
      const speech = speak(instruction);
      const outcomes = await Promise.all(ways(speech).map((way, k) => (k ? pool().run({ ...scene, speech, ...way }, { signal }) : outcome)));
      return { instruction, speech, outcomes, score: worst(outcomes) };
    }),
  );
  const best = checked.sort((a, b) => cost(a.score, a.instruction.parts.length) - cost(b.score, b.instruction.parts.length))[0];
  // The same run once more, recorded this time.
  const at = best.outcomes.reduce((most, o, k) => (toll(o) > toll(best.outcomes[most]) ? k : most), 0);
  const shown = onShort && (await pool().run({ ...scene, speech: best.speech, ...ways(best.speech)[at], record: 0.5 }, { first: true, signal }));
  return { tried: all.length, instruction: best.instruction, checked: summary(best.speech, best.outcomes, shown) };
}

/** How full the place can be. `tell` is called after every run. */
export const room = (place: Place, at: number, tell: () => void, signal?: AbortSignal) =>
  roomIn(place, async (crowd, situation, seed) => {
    const { crushed } = await pool().run({ place: crowd, situation, at, speech: null, obey: MANY, seed }, { signal });
    tell();
    return crushed;
  });
