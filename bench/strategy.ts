// How should the search choose the few announcements that get a second, harder test?
// This tries every announcement four times, so that the best one is known, and counts how often each way of choosing misses it.
//   node bench/strategy.ts               eight cases on several cores (about fifteen minutes), then the comparison
//   node bench/strategy.ts pune rumour   one case, into .cache/strategy
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import { promisify } from "node:util";
import { EXAMPLES } from "../src/lib/places.ts";
import { READY_AT } from "../src/lib/ready.ts";
import { speechOf } from "../src/lib/words.ts";
import { instructions } from "../src/sim/instructions.ts";
import { build, pandal } from "../src/sim/place.ts";
import { LASTS } from "../src/sim/run.ts";
import { FEW, MANY, starter } from "../src/sim/search.ts";
import { SITUATIONS } from "../src/sim/situation.ts";

interface Row {
  id: string;
  parts: number;
  /** One run with half of the people listening, and the four that count: few, many, and both with another crowd. */
  half: number;
  four: number[];
}
const file = (id: string, situation: string) => `.cache/strategy/${id}-${situation}.json`;
const CASES = EXAMPLES.flatMap((p) => ["rain", "rumour", "dark", "fire"].map((situation) => [p.id, situation]));

const [id, situation] = process.argv.slice(2);
if (id) one(id, situation);
else await all();

function one(id: string, situation: string) {
  const { sizes, name, tongues } = EXAMPLES.find((p) => p.id === id)!;
  const built = build(pandal(sizes, name), []);
  const go = starter(built, SITUATIONS[situation]);
  const rows = instructions(built.place, SITUATIONS[situation]).filter((i) => i.parts.length).map((i): Row => {
    const speech = speechOf(i, tongues, situation);
    const caught = (obey: number, seed: number) => {
      const { crushed, inside } = go(speech, obey, seed, LASTS, READY_AT);
      return crushed + inside;
    };
    return { id: i.id, parts: i.parts.length, half: caught(0.5, 1), four: [caught(FEW, 1), caught(MANY, 1), caught(FEW, 2), caught(MANY, 2)] };
  });
  fs.mkdirSync(".cache/strategy", { recursive: true });
  fs.writeFileSync(file(id, situation), JSON.stringify(rows));
}

async function all() {
  const left = CASES.filter(([id, situation]) => !fs.existsSync(file(id, situation)));
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.availableParallelism() - 3)) }, async () => {
    for (let next = left.shift(); next; next = left.shift()) {
      await promisify(execFile)(process.execPath, [import.meta.filename, ...next]);
      console.log(next.join(" "), "done");
    }
  }));

  const worst = (r: Row) => Math.max(...r.four);
  const price = (score: (r: Row) => number) => (a: Row, b: Row) => score(a) + a.parts * 2 - score(b) - b.parts * 2;
  const tables = CASES.map(([id, situation]) => JSON.parse(fs.readFileSync(file(id, situation), "utf8")) as Row[]);
  tables.forEach((rows, k) => {
    const best = [...rows].sort(price(worst)).slice(0, 3);
    console.log(CASES[k].join(" ").padEnd(16), best.map((r) => `${worst(r)} ${r.id}`).join("   "));
  });
  const FIRST: [string, (r: Row) => number][] = [["half of them listen", (r) => r.half], ["few listen", (r) => r.four[0]], ["many listen", (r) => r.four[1]]];
  for (const [name, score] of FIRST)
    for (const keep of [4, 6, 8, 10]) {
      const more = tables.map((rows) => worst([...rows].sort(price(score)).slice(0, keep).sort(price(worst))[0]) - worst([...rows].sort(price(worst))[0]));
      console.log(name.padEnd(20), `best ${keep} again`.padEnd(14), "more people caught than with the best words:", more.join(" "));
    }
}
