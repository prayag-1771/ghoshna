import assert from "node:assert/strict";
import { test } from "node:test";
import { languageOf } from "../src/lib/languages.ts";
import { EXAMPLES } from "../src/lib/places.ts";
import { instructionOf } from "../src/lib/ready.ts";
import ready from "../src/lib/ready.json" with { type: "json" };
import { meaning, speechFrom, speechOf, spokenIn, spokenInAll, verdict } from "../src/lib/words.ts";
import type { Checked } from "../src/sim/check.ts";
import { instructions } from "../src/sim/instructions.ts";
import { build, pandal } from "../src/sim/place.ts";
import { Run } from "../src/sim/run.ts";
import { SITUATIONS } from "../src/sim/situation.ts";

const kolkata = EXAMPLES[0];
const both = instructionOf("lane.stop+hall.stay+passage.on");
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

test("the group where the trouble starts is spoken to first", () => {
  const until = (situation: string) => speechOf(both, kolkata.tongues, situation)!.tongues![0].until!;
  assert.ok(until("rain").front < until("rain").hall);
  assert.ok(until("rumour").hall < until("rumour").front);
  const said = spokenIn(both, "bn-IN", "rumour")!;
  assert.equal(said.lines.length, 4, "an opener and three lines");
  assert.equal(spokenIn(both, "bn-IN", "rumour", "")!.lines.length, 3, "an empty opener means none");
});

test("each language of the crowd is spoken in turn, and shares still add up", () => {
  const speech = speechOf(both, kolkata.tongues, "dark")!;
  assert.deepEqual(speech.tongues!.map((t) => t.share), kolkata.tongues.map((t) => t.share));
  assert.equal(spokenInAll(both, kolkata.tongues, "dark").length, 3);
  for (const [area, shares] of Object.entries(speech.groups)) assert.ok(Math.abs(sum(shares) - 1) < 0.02, area);
  assert.ok(speech.groups.front.stop > 0.6 && speech.groups.hall.stay > 0.6);
});

test("nobody waits for a line that is meant for somebody else", () => {
  const place = pandal();
  const moved = (until: Record<string, number>) => {
    const run = new Run(build(place), SITUATIONS.full, 1, 40).until(5);
    run.say({ groups: { tail: { back: 1 } }, hurry: 1, seconds: 20, reach: 1, tongues: [{ share: 1, seconds: 20, until }] }, 1);
    return run.until(18).outcome().left;
  };
  assert.ok(moved({ tail: 2 }) >= moved({}));
});

test("the verdict compares with saying nothing", () => {
  const of = (crushed: number, inside = 0) => ({ score: { crushed, inside, runs: 4 } }) as Checked;
  assert.equal(verdict(of(471), of(54)), "worse");
  assert.equal(verdict(of(56), of(54)), "same");
  assert.equal(verdict(of(20), of(54)), "better");
  assert.equal(verdict(of(0), of(54)), "safe");
  assert.equal(verdict(of(0, 200), of(300, 100)), "better");
});

test("a sentence typed in one language reaches only those who understand it", () => {
  const understood = { groups: {}, hurry: 0.2, ms: 1 };
  assert.equal(speechFrom("Please stop", "en-IN", understood, kolkata.tongues).tongues![0].share, 0.3);
  assert.equal(languageOf("कृपया थांबा", [{ code: "mr-IN" }]).code, "mr-IN");
  assert.equal(languageOf("कृपया रुकें", [{ code: "hi-IN" }]).code, "hi-IN");
});

test("the ready lines of the examples cover everything that can happen", () => {
  const sheets = ready as Record<string, Record<string, { id: string; before: number; after: number }>>;
  for (const place of EXAMPLES)
    for (const situation of Object.keys(SITUATIONS))
      for (const gate of ["", " way-in", " way-out"]) {
        const line = sheets[place.id]?.[situation + gate];
        assert.ok(line, `${place.id} ${situation}${gate}`);
        assert.ok(line.after <= line.before);
        const known = instructions(pandal(place.sizes), SITUATIONS[situation]).map((i) => i.id);
        assert.ok(known.includes(line.id), line.id);
        if (line.id) assert.equal(spokenInAll(instructionOf(line.id), place.tongues, situation).length, place.tongues.length, meaning(instructionOf(line.id)));
      }
});
