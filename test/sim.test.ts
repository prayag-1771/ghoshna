import assert from "node:assert/strict";
import { test } from "node:test";
import { instructions, PARTS, speechFor } from "../src/sim/instructions.ts";
import { flowThrough, measuredFlow, measuredSpeed, speedAt } from "../src/sim/lab.ts";
import { build, pandal, PANDAL } from "../src/sim/place.ts";
import { run, Run, SPOKEN, type Speech } from "../src/sim/run.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
import { pack, unpack } from "../src/lib/tape.ts";

const near = (ours: number, measured: number, share: number) =>
  assert.ok(Math.abs(ours / measured - 1) < share, `ours ${ours.toFixed(2)}, measured ${measured.toFixed(2)}`);

test("as many people get through a door as in the lab", () => near(flowThrough(1.6), measuredFlow(1.6), 0.12));
test("people slow down in a crowd as much as real people do", () => {
  near(speedAt(0.5), measuredSpeed(0.5), 0.1);
  near(speedAt(2), measuredSpeed(2), 0.12);
});

const small = build(pandal({ ...PANDAL, inside: 120, waiting: 220 }));
const { rain } = SITUATIONS;
const stop = speechFor({ id: "lane.stop", parts: [PARTS.lane[0]] });

test("the same seed gives the same run, also when it carries on from a copy", () => {
  const setup = { built: small, situation: rain, speech: stop, obey: 0.7, seed: 4, seconds: 60 };
  const a = run(setup);
  const b = new Run(small, rain, 4, 60).until(SPOKEN).copy();
  b.say(stop!, 0.7);
  assert.deepEqual(b.until(60).outcome(), a);
  assert.deepEqual(run(setup), a);
});

test("nobody ends up inside a wall, and a recording shows everybody", () => {
  const one = new Run(small, rain, 2, 60, 0.5).until(60);
  const { crowd, recording } = one;
  for (let i = 0; i < crowd.n; i++) {
    const at = Math.floor(crowd.y[i] / 0.2) * small.ground.nx + Math.floor(crowd.x[i] / 0.2);
    assert.equal(small.ground.solid[at], 0);
  }
  const last = (recording!.frames - 1) * recording!.people;
  let shown = 0;
  for (let p = 0; p < recording!.people; p++) if (recording!.xy[(last + p) * 2] !== 65535) shown++;
  assert.equal(shown, crowd.n);
});

test("in the rain, 'leave now' is far worse than silence, and stopping the lane is not", () => {
  const built = build(pandal());
  const leave: Speech = { groups: { hall: { out: 0.6, in: 0.4 }, passage: { back: 0.8, on: 0.2 } }, hurry: 1, seconds: 4, reach: 0.9 };
  const go = (speech: Speech | null) => run({ built, situation: rain, speech, obey: 0.35, seed: 1, seconds: 120 }).crushed;
  const silence = go(null);
  assert.ok(go(leave) > 5 * silence + 100);
  assert.ok(go(stop) <= silence);
});

test("nobody is ever told to stay in a burning hall", () => {
  const ids = instructions(pandal(), SITUATIONS.fire).map((i) => i.id);
  assert.ok(ids.length > 10 && ids.every((id) => !id.includes("hall.stay") && !id.includes("passage.on")));
});

test("a run that is packed for the front page comes back as it was", () => {
  const { recording: a } = run({ built: small, situation: rain, speech: stop, obey: 0.7, seed: 4, seconds: 60 }, 1);
  const b = unpack(pack(a!).buffer);
  assert.deepEqual([b.every, b.frames, b.people], [a!.every, a!.frames, a!.people]);
  assert.deepEqual(b.mood, a!.mood);
  for (let i = 0; i < a!.xy.length; i++) {
    if (a!.xy[i] === 65535) assert.equal(b.xy[i], 65535);
    else assert.ok(Math.abs(a!.xy[i] - b.xy[i]) <= 2.5, `${a!.xy[i]} became ${b.xy[i]}`);
  }
  for (let i = 0; i < a!.tight.length; i++) if (a!.xy[i * 2] !== 65535) assert.ok(a!.tight[i] - b.tight[i] < 4);
});
