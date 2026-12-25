// What different announcements do to the same crowd. node bench/say.ts <situation> <name> ...
import { build, pandal } from "../src/sim/place.ts";
import { run, type Speech } from "../src/sim/run.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
const say = (groups: Speech["groups"], hurry = 0, extra = {}): Speech => ({ groups, hurry, seconds: 6, reach: 0.9, ...extra });
const TRY: Record<string, Speech | null> = {
  nothing: null,
  "leave now": say({ hall: { out: 0.6, in: 0.4 }, passage: { back: 0.7, on: 0.1 } }, 1),
  "lane stop": say({ front: { stop: 1 }, tail: { stop: 1 } }),
  "lane back": say({ front: { stop: 0.5 }, tail: { back: 1 } }),
  "all go back": say({ front: { back: 1 }, tail: { back: 1 } }),
  "walk past": say({ front: { past: 1 }, tail: { stop: 1 } }),
  "hall out": say({ hall: { out: 1 } }),
  "lane stop + hall out": say({ hall: { out: 1 }, front: { stop: 1 }, tail: { stop: 1 } }),
  "lane stop + passage back": say({ passage: { back: 1 }, front: { stop: 1 }, tail: { stop: 1 } }),
  "hall out in turn": say({ hall: { out: 1 } }, 0, { nearestFirst: true }),
};
const [what, ...names] = process.argv.slice(2); const built = build(pandal());
for (const name of names) {
  const t0 = performance.now(); const out = [0.35, 0.7].map((obey) => [1, 2].map((seed) => run({ built, situation: SITUATIONS[what], speech: TRY[name], obey, seed })));
  const s = (performance.now() - t0) / 1000; const f = (k: "crushed" | "inside" | "left") => out.map((o) => o.map((r) => r[k]).join(",")).join(" | ");
  console.log(`${what} / ${name}`.padEnd(32), "crushed", f("crushed").padEnd(20), "still inside", f("inside").padEnd(20), "left", f("left").padEnd(20), "tightest", out[0][0].tightest.toFixed(1), out[0][0].where, `${Math.round(600 / s)}x real time`);
}
