// How fast is one run, on its own? node bench/speed.ts [step in seconds]
import { build, pandal } from "../src/sim/place.ts"; import { run } from "../src/sim/run.ts"; import { SITUATIONS } from "../src/sim/situation.ts";
let t = performance.now(); const built = build(pandal()); console.log("build", (performance.now() - t).toFixed(0), "ms");
for (let k = 0; k < 2; k++) { t = performance.now(); const r = run({ built, situation: SITUATIONS.rain, speech: null, obey: .5, seed: 1 }); const s = (performance.now() - t) / 1000; console.log("run", s.toFixed(2), "s", Math.round(150 / s) + "x real time", "crushed", r.crushed); }
