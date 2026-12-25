// The ready lines of the two example places: what to say for everything that can happen, also when a way is blocked.
//   node bench/ready.ts                       all of them, on several cores, into src/lib/ready.json (about ten minutes)
//   node bench/ready.ts kolkata rain way-in   one of them, printed
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import { promisify } from "node:util";
import { EXAMPLES } from "../src/lib/places.ts";
import { READY_AT, slot, type Ready } from "../src/lib/ready.ts";
import { speechOf } from "../src/lib/words.ts";
import { build, pandal } from "../src/sim/place.ts";
import { MANY, search, starter, worst, type Score } from "../src/sim/search.ts";
import { LASTS } from "../src/sim/run.ts";
import { SITUATIONS } from "../src/sim/situation.ts";

const [id, situation, ...blocked] = process.argv.slice(2);
if (id) console.log(JSON.stringify(one(id, situation, blocked)));
else await all();

function one(id: string, situation: string, blocked: string[]): Ready {
  const place = EXAMPLES.find((p) => p.id === id)!;
  const built = build(pandal(place.sizes, place.name), blocked);
  const total = (s: Score) => s.crushed + s.inside;
  const go = starter(built, SITUATIONS[situation]);
  const before = total(worst([1, 2].map((seed) => go(null, MANY, seed, LASTS, READY_AT))));
  const { checked, tried } = search(built, SITUATIONS[situation], READY_AT, (i) => speechOf(i, place.tongues, situation));
  const best = checked.find((c) => c.instruction.parts.length)!;
  const after = total(best.score);
  return after < before ? { id: best.instruction.id, before, after, tried } : { id: "", before, after: before, tried };
}

async function all() {
  const jobs = EXAMPLES.flatMap((p) => Object.keys(SITUATIONS).flatMap((s) => [[], ["way-in"], ["way-out"]].map((blocked) => ({ place: p.id, situation: s, blocked }))));
  const sheets: Record<string, Record<string, Ready>> = Object.fromEntries(EXAMPLES.map((p) => [p.id, {}]));
  const left = [...jobs];
  const run = promisify(execFile);
  await Promise.all(Array.from({ length: Math.max(1, Math.min(5, os.availableParallelism() - 3)) }, async () => {
    for (let job = left.shift(); job; job = left.shift()) {
      const { stdout } = await run(process.execPath, [import.meta.filename, job.place, job.situation, ...job.blocked]);
      sheets[job.place][slot(job.situation, job.blocked)] = JSON.parse(stdout);
      console.log(job.place.padEnd(8), slot(job.situation, job.blocked).padEnd(15), stdout.trim());
    }
  }));
  // Always in the same order, so that changes are easy to read.
  const rows = EXAMPLES.map((p) => ` ${JSON.stringify(p.id)}: {\n${jobs.filter((j) => j.place === p.id).map((j) => slot(j.situation, j.blocked)).map((s) => `  ${JSON.stringify(s)}: ${JSON.stringify(sheets[p.id][s])}`).join(",\n")}\n }`);
  fs.writeFileSync(new URL("../src/lib/ready.json", import.meta.url), `{\n${rows.join(",\n")}\n}\n`);
}
