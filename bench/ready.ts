// The sheets of the two example places: what to say for everything that can happen, also when a way is blocked, and how full they can be.
//   node bench/ready.ts                       everything, on several cores, into src/lib/ready.json (about ten minutes)
//   node bench/ready.ts room                  only how full the places can be (about half a minute)
//   node bench/ready.ts kolkata rain way-in   one line, printed
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import { promisify } from "node:util";
import { EXAMPLES } from "../src/lib/places.ts";
import ready from "../src/lib/ready.json" with { type: "json" };
import { READY_AT, slot, type Ready, type Sheet } from "../src/lib/ready.ts";
import { speechOf } from "../src/lib/words.ts";
import { build, pandal } from "../src/sim/place.ts";
import { MANY, search, starter, worst, type Score } from "../src/sim/search.ts";
import { roomIn } from "../src/sim/room.ts";
import { LASTS } from "../src/sim/run.ts";
import { SITUATIONS } from "../src/sim/situation.ts";

const [id, situation, ...blocked] = process.argv.slice(2);
if (situation) console.log(JSON.stringify(situation === "room" ? await room(id) : one(id, situation, blocked)));
else await all(id === "room");

function room(id: string) {
  const { sizes } = EXAMPLES.find((p) => p.id === id)!;
  return roomIn(pandal(sizes), (crowd, situation, seed) => starter(build(crowd, []), SITUATIONS[situation])(null, MANY, seed, LASTS, READY_AT).crushed);
}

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

async function all(rooms: boolean) {
  const sheets = ready as unknown as Record<string, Sheet>;
  const lines = Object.keys(SITUATIONS).flatMap((situation) => [[], ["way-in"], ["way-out"]].map((blocked) => ({ situation, blocked })));
  const jobs = EXAMPLES.flatMap((p) => [{ situation: "room", blocked: [] }, ...(rooms ? [] : lines)].map((job) => ({ place: p.id, ...job })));
  const run = promisify(execFile);
  await Promise.all(Array.from({ length: Math.max(1, Math.min(5, os.availableParallelism() - 3)) }, async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { stdout } = await run(process.execPath, [import.meta.filename, job.place, job.situation, ...job.blocked]);
      const sheet = sheets[job.place];
      if (job.situation === "room") sheet.room = JSON.parse(stdout);
      else sheet.lines[slot(job.situation, job.blocked)] = JSON.parse(stdout);
      console.log(job.place.padEnd(8), slot(job.situation, job.blocked).padEnd(15), stdout.trim());
    }
  }));
  // Always in the same order and one to a row, so that changes are easy to read.
  const rows = EXAMPLES.map(({ id }) => {
    const said = lines.map((l) => slot(l.situation, l.blocked)).map((s) => `   ${JSON.stringify(s)}: ${JSON.stringify(sheets[id].lines[s])}`);
    return ` ${JSON.stringify(id)}: {\n  "room": ${JSON.stringify(sheets[id].room)},\n  "lines": {\n${said.join(",\n")}\n  }\n }`;
  });
  fs.writeFileSync(new URL("../src/lib/ready.json", import.meta.url), `{\n${rows.join(",\n")}\n}\n`);
}
