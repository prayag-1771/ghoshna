import assert from "node:assert/strict";
import { test } from "node:test";
import { named } from "../src/lib/keep.ts";
import { languageOf } from "../src/lib/languages.ts";
import { EXAMPLES, fromLink, linkTo } from "../src/lib/places.ts";
import { instructionOf, type Sheet } from "../src/lib/ready.ts";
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
  const sheets = ready as unknown as Record<string, Sheet>;
  for (const place of EXAMPLES)
    for (const situation of Object.keys(SITUATIONS))
      for (const gate of ["", " way-in", " way-out"]) {
        const line = sheets[place.id]?.lines[situation + gate];
        assert.ok(line, `${place.id} ${situation}${gate}`);
        assert.ok(line.after <= line.before);
        const known = instructions(pandal(place.sizes), SITUATIONS[situation]).map((i) => i.id);
        assert.ok(known.includes(line.id), line.id);
        if (line.id) assert.equal(spokenInAll(instructionOf(line.id), place.tongues, situation).length, place.tongues.length, meaning(instructionOf(line.id)));
      }
});

test("a place survives being sent as a link, and a broken link is not opened", () => {
  const { sizes, tongues } = EXAMPLES[1];
  const place = { id: "k3f9x2a", name: "শিবতলা সার্বজনীন & friends, gate #2", sizes, tongues };
  const link = linkTo(place).split("#")[1];
  assert.deepEqual(fromLink(`#${link}`), place);
  const without = (key: string, value?: string) => {
    const q = new URLSearchParams(link);
    if (value === undefined) q.delete(key);
    else q.set(key, value);
    return fromLink(`#${q}`);
  };
  assert.equal(fromLink(""), null);
  assert.equal(fromLink(`#${link.slice(0, 60)}`), null);
  assert.equal(without("gate"), null);
  assert.equal(without("inside", "1e9"), null);
  assert.equal(without("lane", "wide"), null);
  assert.equal(without("id", "kolkata"), null);
  assert.equal(without("mr-IN", "7"), null);
  assert.equal(without("mr-IN")?.tongues.length, 1);
});

test("every file a page needs is found, in whichever folder the server puts it", () => {
  for (const folder of ["/_next/static", "/_next/static/immutable"]) {
    const page = `<link href="${folder}/chunks/3m2y.css"/><script src="${folder}/chunks/0vs_ty4l-5.js?dpl=1"></script>`;
    assert.deepEqual(named(page, "/places/kolkata"), [`${folder}/chunks/3m2y.css`, `${folder}/chunks/0vs_ty4l-5.js`]);
    const script = `f("${folder.slice(7)}/chunks/turbopack-worker-17xj_5b1odm-9_.js")`;
    assert.deepEqual(named(script, `${folder}/chunks/a.js`), [`${folder}/chunks/turbopack-worker-17xj_5b1odm-9_.js`]);
    assert.deepEqual(named("src:url(../media/anek-latin.1x~a.woff2)", `${folder}/chunks/3m2y.css`), [`${folder}/media/anek-latin.1x~a.woff2`]);
  }
});
