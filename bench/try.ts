// A few instructions side by side. node bench/try.ts <situation> <second it is said> <instruction id> ...
import { instructions, speechFor } from "../src/sim/instructions.ts";
import { build, pandal } from "../src/sim/place.ts";
import { LASTS } from "../src/sim/run.ts";
import { FEW, MANY, starter } from "../src/sim/search.ts";
import { SITUATIONS } from "../src/sim/situation.ts";

const [what, at, ...ids] = process.argv.slice(2);
const built = build(pandal());
const go = starter(built, SITUATIONS[what]);
const all = instructions(built.place, SITUATIONS[what]);
for (const id of ids) {
  const speech = speechFor(all.find((i) => i.id === (id === "nothing" ? "" : id))!);
  const runs = [FEW, MANY].flatMap((obey) => [1, 2].map((seed) => go(speech, obey, seed, LASTS, Number(at))));
  console.log(what.padEnd(7), `at ${at} s`.padEnd(8), "crushed", runs.map((r) => r.crushed).join(", ").padEnd(20), "inside", runs.map((r) => r.inside).join(", ").padEnd(18), runs[0].where, "|", id);
}
