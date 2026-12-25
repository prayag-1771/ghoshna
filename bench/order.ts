// Whom to speak to first? The same lines in another order, said ten seconds into the run.
//   node bench/order.ts rumour "lane.stop hall.stay passage.on" "hall.stay passage.on lane.stop"
import { EXAMPLES } from "../src/lib/places.ts";
import { speechOf } from "../src/lib/words.ts";
import { instructions } from "../src/sim/instructions.ts";
import { build, pandal } from "../src/sim/place.ts";
import { LASTS, type Said } from "../src/sim/run.ts";
import { FEW, MANY, starter } from "../src/sim/search.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
import { LINES, OPENERS } from "../src/voice/lines.ts";

const [what, ...orders] = process.argv.slice(2);
const place = EXAMPLES[0];
const built = build(pandal(place.sizes, place.name));
const go = starter(built, SITUATIONS[what]);
for (const order of orders) {
  const ids = order.split(" ");
  const instruction = instructions(built.place, SITUATIONS[what]).find((i) => i.parts.length === ids.length && i.parts.every((p) => ids.includes(p.id)))!;
  const tongues = place.tongues.map(({ code, share }): Said => {
    const until: Record<string, number> = {};
    let seconds = 0;
    for (const id of [OPENERS[what], ...ids]) {
      seconds += LINES[id].in[code]!.seconds + 0.5;
      for (const area of Object.keys(LINES[id].want)) until[area] ??= seconds - 0.5;
    }
    return { share, seconds, until };
  });
  const speech = { ...speechOf(instruction, place.tongues, what)!, tongues };
  const people = [FEW, MANY].flatMap((obey) => [1, 2, 3].map((seed) => go(speech, obey, seed, LASTS, 10))).map((r) => r.crushed + r.inside);
  console.log(what.padEnd(7), "mean", String(Math.round(people.reduce((a, b) => a + b) / people.length)).padStart(4), "worst", String(Math.max(...people)).padStart(4), "|", people.join(", ").padEnd(30), "|", order);
}
