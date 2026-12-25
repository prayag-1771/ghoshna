// The full search for one situation. node bench/search.ts rain
import { build, pandal } from "../src/sim/place.ts"; import { search } from "../src/sim/search.ts"; import { SITUATIONS } from "../src/sim/situation.ts";
const what = process.argv[2]; const t = performance.now(); const { first, checked, tried } = search(build(pandal()), SITUATIONS[what]);
console.log(`== ${what}: ${tried} tried in ${((performance.now() - t) / 1000).toFixed(1)} s, ${first.filter((f) => f.score.crushed === 0 && !f.score.inside).length} with nobody crushed or left inside`);
for (const c of checked) console.log(String(c.score.crushed).padStart(4), "crushed", String(c.score.inside).padStart(4), "inside |", c.instruction.parts.map((p) => p.text).join("; ") || "Say nothing");
console.log("  worst:", first.slice().sort((a, b) => b.score.crushed - a.score.crushed).slice(0, 3).map((f) => `${f.score.crushed} ${f.instruction.id}`).join(" | "));
