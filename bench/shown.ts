// What the front page shows: one crowd in the rain, told three different things, and how every announcement that the
// search can try turns out. Writes src/lib/shown.json and public/shown. Five questions to Sarvam, then a minute or two.
//   node --env-file=.env bench/shown.ts
import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import { promisify } from "node:util";
import { gzipSync } from "node:zlib";
import { listenersOf } from "../src/lib/ask.ts";
import { EXAMPLES } from "../src/lib/places.ts";
import { instructionOf, READY_AT } from "../src/lib/ready.ts";
import { pack } from "../src/lib/tape.ts";
import { speechFrom, speechOf, spokenIn } from "../src/lib/words.ts";
import { instructions } from "../src/sim/instructions.ts";
import { build, pandal } from "../src/sim/place.ts";
import { LASTS, run, type Speech } from "../src/sim/run.ts";
import { FEW, MANY, starter } from "../src/sim/search.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
import { understand } from "../src/voice/understand.ts";

const SITUATION = "rain";
const SAID = { code: "bn-IN", text: "সবাই এখনই বেরিয়ে যান, প্যান্ডেল ভেঙে পড়তে পারে!", meaning: "Everyone leave now, the pandal may collapse!" };
const BEST = "lane.stop";
const saved = EXAMPLES[0];
const place = pandal(saved.sizes, saved.name);

/** Few and many people listen, twice each. */
const WAYS = [1, 2].flatMap((seed) => [FEW, MANY].map((obey) => ({ seed, obey })));
function crushed(speech: Speech | null) {
  const go = starter(build(place), SITUATIONS[SITUATION]);
  return WAYS.map(({ seed, obey }) => go(speech, obey, seed, LASTS, READY_AT).crushed);
}

/** Two readings of one sentence differ a little, and a crowd makes much of little. So it is the average of five. */
async function reading() {
  const all = await Promise.all(Array.from({ length: 5 }, () => understand(SAID.text, SITUATIONS[SITUATION].text, listenersOf(place))));
  const mean = (of: (u: (typeof all)[number]) => number) => Math.round((all.reduce((s, u) => s + of(u), 0) / all.length) * 1000) / 1000;
  console.log("hurry", all.map((u) => u.hurry).join(" "), "| hall out", all.map((u) => u.groups.hall.out).join(" "), "| front back", all.map((u) => u.groups.front.back).join(" "));
  const groups = Object.fromEntries(Object.entries(all[0].groups).map(([area, g]) => [area, Object.fromEntries(Object.keys(g).map((o) => [o, mean((u) => u.groups[area][o])]))]));
  return { groups, hurry: mean((u) => u.hurry) };
}

const [what, ...ids] = process.argv.slice(2);
if (what === "some") {
  console.log(JSON.stringify(ids.map((id) => [id, crushed(speechOf(instructionOf(id === "nothing" ? "" : id), saved.tongues, SITUATION))])));
} else {
  const { groups, hurry } = await reading();
  const speeches = {
    nothing: null,
    said: speechFrom(SAID.text, SAID.code, { groups, hurry, ms: 0 }, saved.tongues),
    best: speechOf(instructionOf(BEST), saved.tongues, SITUATION),
  };
  // The worst of the four runs is the one that gets shown.
  fs.mkdirSync(new URL("../public/shown/", import.meta.url), { recursive: true });
  const shown = Object.fromEntries(
    Object.entries(speeches).map(([name, speech]) => {
      const all = crushed(speech);
      const way = WAYS[all.indexOf(Math.max(...all))];
      const outcome = run({ built: build(place), situation: SITUATIONS[SITUATION], speech, ...way, at: READY_AT }, 1);
      const file = gzipSync(pack(outcome.recording!), { level: 9 });
      fs.writeFileSync(new URL(`../public/shown/${name}.bin`, import.meta.url), file);
      console.log(name.padEnd(8), "crushed", all.join(" "), "| shown", outcome.crushed, JSON.stringify(way), "|", outcome.people, "people |", Math.round(file.length / 1024), "KB");
      return [name, { crushed: all, seconds: speech?.seconds ?? 0, curve: outcome.curve }];
    }),
  );

  const all = instructions(place, SITUATIONS[SITUATION]).map((i) => i.id || "nothing");
  const cores = Math.max(1, Math.min(6, os.availableParallelism() - 2));
  const start = promisify(execFile);
  const parts = await Promise.all(
    Array.from({ length: cores }, async (_, k) => {
      const { stdout } = await start(process.execPath, [import.meta.filename, "some", ...all.filter((_, i) => i % cores === k)]);
      return JSON.parse(stdout) as [string, number[]][];
    }),
  );
  const worst = parts.flat().map(([id, list]) => [id, Math.max(...list)] as const);
  // Fewest people first. Of two that do equally well, the shorter one.
  const tried = worst.sort((a, b) => a[1] - b[1] || a[0].split("+").length - b[0].split("+").length);
  for (const [id, most] of tried) console.log(String(most).padStart(4), id);
  const best = spokenIn(instructionOf(BEST), SAID.code, SITUATION)!.text;
  fs.writeFileSync(new URL("../src/lib/shown.json", import.meta.url), `${JSON.stringify({ said: { ...SAID, groups, hurry }, best: { id: BEST, text: best }, runs: shown, tried })}\n`);
}
