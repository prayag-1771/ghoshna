// Runs the two experiments and prints them next to the measured numbers.
import { flowThrough, measuredFlow, measuredSpeed, speedAt } from "../src/sim/lab.ts";
const [part, ...rest] = process.argv.slice(2); const t0 = performance.now();
for (const v of rest.map(Number)) { const ours = part === "speed" ? speedAt(v) : [3, 4, 5].reduce((s, k) => s + flowThrough(v, k), 0) / 3; const real = part === "speed" ? measuredSpeed(v) : measuredFlow(v); console.log(part, v, "ours", ours.toFixed(2), "measured", real.toFixed(2), `${Math.round((ours / real - 1) * 100)}%`); }
console.log(((performance.now() - t0) / 1000).toFixed(1) + " s");
