/** Checks one announcement, and searches for a better one, with the workers. */
import { instructions, speechFor, type Instruction } from "./instructions.ts";
import type { Place } from "./place.ts";
import { pool } from "./pool.ts";
import { SPOKEN, type Outcome, type Speech } from "./run.ts";
import { FEW, MANY, rank, shortlist, worst, type Found, type Score } from "./search.ts";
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

/** Four runs: few and many people listen, twice each. The worst one counts. */
export async function check(scene: Scene, speech: Speech | null, signal?: AbortSignal): Promise<Checked> {
  const ways = SEEDS.flatMap((seed) => (speech ? [FEW, MANY] : [MANY]).map((obey) => ({ seed, obey })));
  const outcomes = await Promise.all(ways.map((way) => pool().run({ ...scene, speech, ...way, record: 0.5 }, { first: true, signal })));
  const each = outcomes.map((o) => o.crushed + o.inside);
  return {
    speech,
    score: worst(outcomes),
    range: [Math.min(...outcomes.map((o) => o.crushed)), Math.max(...outcomes.map((o) => o.crushed))],
    shown: outcomes[each.indexOf(Math.max(...each))],
  };
}

export interface Tried {
  instruction: Instruction;
  outcome: Outcome;
}

/** How each instruction is spoken: which part of the crowd really does what, and how long it takes to say. */
export type Speak = (instruction: Instruction) => Speech | null;

/** Quick round over everything, then a careful one over the best few. */
export async function find(
  scene: Scene,
  tell: (tried: Tried) => void,
  speak: Speak = speechFor,
  signal?: AbortSignal,
  /** Called with the best few, before they are tried again. */
  onShort?: (short: Found[]) => void,
) {
  const all = instructions(scene.place, SITUATIONS[scene.situation]);
  const first: Found[] = [];
  await Promise.all(
    all.map(async (instruction) => {
      const outcome = await pool().run({ ...scene, speech: speak(instruction), obey: 0.5, seed: 1, seconds: (scene.at ?? SPOKEN) + 80, record: 2 }, { signal });
      first.push({ instruction, score: worst([outcome]) });
      tell({ instruction, outcome });
    }),
  );
  const short = shortlist(first);
  onShort?.(short);
  const checked = await Promise.all(
    short.map(async ({ instruction }) => {
      const outcomes = await Promise.all(
        SEEDS.flatMap((seed) => [FEW, MANY].map((obey) => pool().run({ ...scene, speech: speak(instruction), obey, seed }, { signal }))),
      );
      return { instruction, score: worst(outcomes) };
    }),
  );
  return { tried: all.length, first, checked: rank(checked) };
}

/** How many people can be here before somebody gets crushed, if nobody says anything. */
export async function limit(scene: Scene, share: number[], signal?: AbortSignal) {
  const { place } = scene;
  return Promise.all(
    share.map(async (part) => {
      const crowd = place.crowd.map((c) => ({ ...c, count: Math.round(c.count * part) }));
      const arrivals = place.arrivals.map((a) => ({ ...a, perMinute: a.perMinute * part }));
      const outcome = await pool().run({ ...scene, place: { ...place, crowd, arrivals }, speech: null, obey: 1, seed: 1 }, { signal });
      return { people: crowd.reduce((s, c) => s + c.count, 0), crushed: outcome.crushed };
    }),
  );
}
