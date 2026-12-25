import assert from "node:assert/strict";
import { test } from "node:test";
import { instructions, PARTS, speechFor } from "../src/sim/instructions.ts";
import { flowThrough, measuredFlow, measuredSpeed, speedAt } from "../src/sim/lab.ts";
import { build, pandal, PANDAL } from "../src/sim/place.ts";
import { closeAt, FILLS, filled, peopleIn } from "../src/sim/room.ts";
import { run, Run, SPOKEN, type Speech } from "../src/sim/run.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
import ready from "../src/lib/ready.json" with { type: "json" };
import { READY_AT } from "../src/lib/ready.ts";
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
  const a = run(setup, 1);
  const start = new Run(small, rain, 4, 60, 1).until(SPOKEN);
  // Twice, because one announcement must leave no trace in the next.
  for (let k = 0; k < 2; k++) {
    const b = start.copy();
    b.say(stop!, 0.7);
    assert.deepEqual(b.until(60).outcome(), a);
  }
  assert.deepEqual(run(setup, 1), a);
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

test("the gate closes at the last crowd that comes through rain and a rumour, with every smaller one", () => {
  const people = [100, 200, 300, 400];
  assert.equal(closeAt({ people, rain: [0, 0, 2, 9], rumour: [0, 1, 50, 80] }), 1);
  assert.equal(closeAt({ people, rain: [0, 0, 0, 0], rumour: [0, 8, 0, 0] }), 0);
  assert.equal(closeAt({ people, rain: [0, 0, 0, 0], rumour: [0, 0, 0, 3] }), 3);
  assert.equal(closeAt({ people, rain: [4, 0, 0, 0], rumour: [0, 0, 0, 0] }), -1);
});

test("the number on the sheet of the example is the one the simulation gives", () => {
  const { room } = ready.kolkata;
  const next = closeAt(room) + 1;
  const place = filled(pandal(), FILLS[next]);
  assert.equal(peopleIn(place), room.people[next]);
  const caught = [1, 2].map((seed) => run({ built: build(place), situation: SITUATIONS.rumour, speech: null, obey: 0.7, seed, at: READY_AT }).crushed);
  assert.equal(Math.max(...caught), room.rumour[next]);
});
