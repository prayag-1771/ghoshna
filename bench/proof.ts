// The numbers behind the page "How we know", into src/lib/proof.json. About a minute.
//   node bench/proof.ts
// The answers Sarvam gave in the test of understanding are read from .cache (bench/voice/meaning.ts asks for them).
import { execFile } from "node:child_process";
import fs from "node:fs";
import { promisify } from "node:util";
import { EXAMPLES } from "../src/lib/places.ts";
import { flowThrough, measuredFlow, measuredSpeed, speedAt } from "../src/sim/lab.ts";
import shown from "../src/lib/shown.json" with { type: "json" };
import { instructionOf, READY_AT } from "../src/lib/ready.ts";
import { speechFrom, speechOf } from "../src/lib/words.ts";
import { build, pandal } from "../src/sim/place.ts";
import { LASTS, Run, run } from "../src/sim/run.ts";
import { FEW, MANY } from "../src/sim/search.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
import { meaning } from "./voice/meaning.ts";

const DENSITIES = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
const DOORS = [0.9, 1.2, 1.6, 2, 2.4];
/** The same pandal with fewer and with more people, and nobody says anything. */
const CROWDS = [0.5, 0.7, 0.8, 0.9, 1, 1.1, 1.2];
/** Seconds that somebody has to be in danger before it counts. We use 30. */
const LONG = [15, 30, 60];
const round = (n: number) => Math.round(n * 1000) / 1000;

function people(share: number) {
  const { sizes, name } = EXAMPLES[0];
  const at = pandal(sizes, name);
  const place = {
    ...at,
    crowd: at.crowd.map((c) => ({ ...c, count: Math.round(c.count * share) })),
    arrivals: at.arrivals.map((a) => ({ ...a, perMinute: a.perMinute * share })),
  };
  const crushed = [1, 2, 3].map((seed) => run({ built: build(place), situation: SITUATIONS.rain, speech: null, obey: 1, seed, seconds: LASTS }).crushed);
  return { people: place.crowd.reduce((s, c) => s + c.count, 0), crushed: Math.max(...crushed) };
}

/** Do the same announcements come out best and worst when the limit is another one? */
function long(seconds: number) {
  const { sizes, name, tongues } = EXAMPLES[0];
  const built = build(pandal(sizes, name));
  const speeches = {
    nothing: null,
    leaveNow: speechFrom(shown.said.text, shown.said.code, { ...shown.said, ms: 0 }, tongues),
    hallOut: speechOf(instructionOf("hall.out"), tongues, "rain"),
    laneStop: speechOf(instructionOf("lane.stop"), tongues, "rain"),
  };
  const starts = [1, 2].map((seed) => {
    const one = new Run(built, SITUATIONS.rain, seed);
    one.tooLong = seconds;
    return one.until(READY_AT);
  });
  const worst = Object.entries(speeches).map(([key, speech]) => {
    const all = starts.flatMap((start) =>
      (speech ? [FEW, MANY] : [MANY]).map((obey) => {
        const one = start.copy();
        if (speech) one.say(speech, obey);
        return one.until(LASTS).outcome().crushed;
      }),
    );
    return [key, Math.max(...all)];
  });
  return { seconds, ...Object.fromEntries(worst) };
}

const jobs: Record<string, (value: number) => unknown> = {
  speed: (density) => ({ density, ours: round(speedAt(density)), measured: round(measuredSpeed(density)) }),
  door: (width) => ({ width, ours: round([3, 4, 5].reduce((s, seed) => s + flowThrough(width, seed), 0) / 3), measured: round(measuredFlow(width)) }),
  people,
  long,
};

const [what, value] = process.argv.slice(2);
if (what) console.log(JSON.stringify(jobs[what](Number(value))));
else {
  const start = promisify(execFile);
  // The long ones first, five at a time.
  const list = [...LONG.map((v) => ["long", v]), ...CROWDS.toReversed().map((v) => ["people", v]), ...DOORS.map((v) => ["door", v]), ...DENSITIES.map((v) => ["speed", v])] as [string, number][];
  const done: Record<string, { [key: string]: number }[]> = { speed: [], door: [], people: [], long: [] };
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let job = list.shift(); job; job = list.shift()) done[job[0]].push(JSON.parse((await start(process.execPath, [import.meta.filename, job[0], String(job[1])])).stdout));
    }),
  );
  for (const all of Object.values(done)) all.sort((a, b) => Object.values(a)[0] - Object.values(b)[0]);

  const scores = async (name: string) => {
    const { announcements, groups, byLanguage, byKind, middleTimeMs } = await meaning(name);
    return { announcements, ...groups, byLanguage, byKind, middleTimeMs };
  };
  const understanding = { first: await scores("first"), fresh: await scores("fresh"), shipped: await scores("shipped") };
  fs.writeFileSync(new URL("../src/lib/proof.json", import.meta.url), `${JSON.stringify({ ...done, understanding })}\n`);
  for (const [name, all] of Object.entries(done)) for (const one of all) console.log(name.padEnd(7), JSON.stringify(one), "measured" in one ? `${Math.round((one.ours / one.measured - 1) * 100)}%` : "");
  for (const [name, s] of Object.entries(understanding)) console.log(name.padEnd(8), `${s.right} of ${s.of}`, `${s.announcements} announcements`, s.middleTimeMs, "ms", JSON.stringify(s.byKind), JSON.stringify(s.byLanguage));
}
