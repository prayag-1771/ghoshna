import assert from "node:assert/strict";
import fs from "node:fs";
import { afterEach, beforeEach, test } from "node:test";
import { instructions } from "../src/sim/instructions.ts";
import { pandal } from "../src/sim/place.ts";
import { SITUATIONS } from "../src/sim/situation.ts";
import { POST as hear } from "../src/app/api/hear/route.ts";
import { POST as report } from "../src/app/api/report/route.ts";
import { POST as say } from "../src/app/api/say/route.ts";
import { POST as understand } from "../src/app/api/understand/route.ts";
import { NOT, soundsLikeDanger } from "../src/voice/alike.ts";
import { allow, forget, LIMITS, Refusal } from "../src/voice/guard.ts";
import { CHECK_FIRST, LANGUAGES, LINES, OPENERS } from "../src/voice/lines.ts";
import { reportFrom, SURE } from "../src/voice/report.ts";
import { VOICES } from "../src/voice/say.ts";
import { decide } from "../src/voice/sarvam.ts";
import { questionsFor, sharesFrom } from "../src/voice/understand.ts";

// Nothing here goes to the network: these are answers the service really gave, saved once.
const saved = JSON.parse(fs.readFileSync(new URL("./voice-replies.json", import.meta.url), "utf8"));
const listeners = pandal().areas.map((a) => ({ id: a.id, where: a.where, doing: a.doing, options: Object.fromEntries(a.options.map((o) => [o.id, o.text])) }));
const gates = [{ id: "way-in", name: "Way in" }, { id: "way-out", name: "Way out" }];

const realFetch = globalThis.fetch;
const key = process.env.SARVAM_API_KEY;
let calls: { path: string; init: RequestInit }[] = [];
/** Answers every request with the next reply. The last one is used again and again. */
function pretend(...replies: { status?: number; body: unknown }[]) {
  calls = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ path: new URL(url).pathname, init });
    const { status = 200, body } = replies[Math.min(calls.length, replies.length) - 1];
    return Response.json(body, { status });
  }) as typeof fetch;
}
beforeEach(() => {
  forget();
  process.env.SARVAM_API_KEY = "test-key";
  globalThis.fetch = (() => assert.fail("a test tried to use the network")) as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
  if (key === undefined) delete process.env.SARVAM_API_KEY;
  else process.env.SARVAM_API_KEY = key;
});

const post = (body: BodyInit, headers: Record<string, string> = {}) => new Request("http://localhost/api", { method: "POST", body, headers });
const json = (body: unknown) => post(JSON.stringify(body), { "content-type": "application/json" });
const recording = (size = 20_000, type = "audio/webm;codecs=opus") => post(new Uint8Array(size), { "content-type": type });
const sum = (shares: Record<string, number>) => Object.values(shares).reduce((a, b) => a + b, 0);

test("every part of the crowd is asked once, and can always say that the words are not for them", () => {
  const questions = questionsFor(listeners);
  assert.deepEqual(Object.keys(questions), [...listeners.map((l) => l.id), "hurry"]);
  for (const l of listeners) assert.deepEqual(Object.keys(questions[l.id].criteria!), [...Object.keys(l.options), "same"]);
});

test("probabilities become shares that add up to the whole group", () => {
  const { groups, hurry } = sharesFrom(saved.understand.answers, listeners);
  for (const l of listeners) assert.ok(Math.abs(sum(groups[l.id]) - 1) < 0.01, l.id);
  assert.ok(groups.tail.back > 0.7, "the end of the line goes back");
  assert.ok(groups.hall.same + groups.hall.stay > 0.7, "the hall carries on");
  assert.ok(hurry < 0.2);
});

test("a group the service forgot carries on as before", () => {
  assert.deepEqual(sharesFrom({}, listeners.slice(0, 1)).groups.hall, { stay: 0, out: 0, in: 0, same: 1 });
});

test("/api/understand answers with shares for every group", async () => {
  pretend({ body: saved.understand });
  const answer = await understand(json({ text: "Go back", situation: SITUATIONS.full.text, listeners }));
  assert.equal(answer.status, 200);
  const body = await answer.json();
  assert.deepEqual(Object.keys(body.groups), listeners.map((l) => l.id));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/v2/systemone");
});

test("/api/hear passes the recording on and returns the words and the language", async () => {
  pretend({ body: saved.hear });
  const answer = await hear(recording());
  assert.equal(answer.status, 200);
  const body = await answer.json();
  assert.equal(body.text, saved.hear.transcript);
  assert.equal(body.language, saved.hear.language_code);
  const form = calls[0].init.body as FormData;
  assert.equal(form.get("language_code"), "unknown");
  assert.equal((form.get("file") as File).name, "voice.webm");
});

test("a volunteer's report works typed and spoken", async () => {
  pretend({ body: saved.report });
  const typed = await (await report(json({ text: "The way out is jammed", gates }))).json();
  assert.equal(typed.gate, "way-out");
  assert.equal(typed.state, "blocked");
  assert.ok(typed.sure >= SURE);

  pretend({ body: saved.hear }, { body: saved.report });
  const form = new FormData();
  form.append("audio", new Blob([new Uint8Array(20_000)], { type: "audio/mp4" }));
  form.append("gates", JSON.stringify(gates));
  const spoken = await (await report(new Request("http://localhost/api", { method: "POST", body: form }))).json();
  assert.equal(spoken.gate, "way-out");
  assert.equal(spoken.heard.text, saved.hear.transcript);
});

test("an unclear report is never acted on", () => {
  const p = (choice: string, value: number) => ({ type: "choice", choice, probabilities: { [choice]: value } });
  assert.deepEqual(reportFrom({ gate: p("none", 0.9), state: p("blocked", 0.9) }), { gate: null, state: "blocked", sure: 0 });
  assert.equal(reportFrom({ gate: p("way-in", 0.55), state: p("blocked", 0.99) }).sure, 0.55);
  assert.deepEqual(reportFrom({}), { gate: null, state: null, sure: 0 });
});

test("/api/say sends a ready line to its recording, and speaks the rest only once", async () => {
  const ready = LINES["lane.back"].in["bn-IN"]!;
  const known = await say(json({ text: ready.text, language: "bn-IN" }));
  assert.equal(known.status, 303);
  assert.equal(known.headers.get("location"), ready.file);

  pretend({ body: { audios: [Buffer.from("sound").toString("base64")] } });
  const words = { text: `Please wait at the lamp ${Date.now()}`, language: "en-IN" };
  const first = await say(json(words));
  assert.equal(first.headers.get("content-type"), "audio/mpeg");
  assert.equal(await first.text(), "sound");
  assert.equal(await (await say(json(words))).text(), "sound");
  assert.equal(calls.length, 1);
});

test("every mistake is answered with a sentence a person can act on, before anything is spent", async () => {
  const form = new FormData();
  form.append("gates", JSON.stringify(gates));
  const wrong: [number, Promise<Response>][] = [
    [400, understand(post(""))],
    [400, understand(json({ text: "Stop" }))],
    [400, understand(json({ text: "  ", listeners }))],
    [413, understand(json({ text: "a".repeat(LIMITS.letters + 1), listeners }))],
    [415, hear(recording(20_000, "image/png"))],
    [400, hear(recording(10))],
    [413, hear(recording(LIMITS.audioBytes + 1))],
    [400, report(json({ text: "gate two is jammed" }))],
    [400, report(new Request("http://localhost/api", { method: "POST", body: form }))],
    [400, say(json({ text: "Hello there", language: "xx-XX" }))],
  ];
  for (const [status, answer] of wrong) {
    const a = await answer;
    const { error } = await a.json();
    assert.equal(a.status, status, error);
    assert.match(error, /^[A-Z].{15,}\.$/);
  }
});

test("when the credit is gone or the service is down, the page is told in plain words", async () => {
  for (const [from, to] of [[402, 503], [401, 503], [400, 422]]) {
    pretend({ status: from, body: { error: { message: "secret detail" } } });
    const answer = await understand(json({ text: "Stop", listeners }));
    const { error } = await answer.json();
    assert.equal(answer.status, to);
    assert.doesNotMatch(error, /secret|test-key/);
    assert.equal(calls.length, 1, "no use in asking again");
  }
});

test("a busy service is asked again", async () => {
  pretend({ status: 429, body: {} }, { body: saved.understand });
  assert.ok((await decide({}, {})).answers.tail);
  assert.equal(calls.length, 2);
});

test("one visitor can't use up everything, and a new day starts from zero", () => {
  const from = (ip: string) => new Request("http://localhost", { headers: { "x-forwarded-for": `${ip}, 10.0.0.1` } });
  const noon = Date.parse("2026-12-25T06:30:00Z");
  for (let i = 0; i < LIMITS.perVisitor; i++) allow(from("1.1.1.1"), 0.1, noon + i);
  assert.throws(() => allow(from("1.1.1.1"), 0.1, noon + 1000), Refusal);
  allow(from("2.2.2.2"), 0.1, noon + 1000);
  allow(from("1.1.1.1"), 0.1, noon + 11 * 60_000);
  assert.throws(() => allow(from("3.3.3.3"), LIMITS.visitorPaise + 1, noon), /today's share/);
  for (let i = 0; i < Math.floor(LIMITS.dayPaise / LIMITS.visitorPaise) - 1; i++) allow(from(`9.9.9.${i}`), LIMITS.visitorPaise, noon + 1000);
  assert.throws(() => allow(from("4.4.4.4"), LIMITS.visitorPaise, noon + 1000), /ready announcements still work/);
  allow(from("4.4.4.4"), LIMITS.visitorPaise, noon + 24 * 3_600_000);
});

test("other websites can't spend the credit", () => {
  const ask = (origin?: string) => allow(new Request("https://ghoshna.test/api/say", { headers: { host: "ghoshna.test", ...(origin && { origin }) } }), 0.1);
  ask();
  ask("https://ghoshna.test");
  assert.throws(() => ask("https://elsewhere.test"), /Ghoshna website/);
  assert.throws(() => ask("null"), /Ghoshna website/);
});

test("every instruction the search can pick is recorded in all eleven languages", () => {
  assert.equal(Object.keys(LANGUAGES).length, 11);
  assert.deepEqual(Object.keys(VOICES).sort(), Object.keys(LANGUAGES).sort());
  const ids = new Set(Object.values(SITUATIONS).flatMap((s) => instructions(pandal(), s).flatMap((i) => i.parts.map((p) => p.id))));
  for (const id of [...ids, ...Object.values(OPENERS), ...CHECK_FIRST])
    for (const code of Object.keys(LANGUAGES)) {
      const line = LINES[id]?.in[code];
      assert.ok(line?.file, `${id} ${code}`);
      assert.ok(line.seconds > 0.8 && line.seconds < 14, `${id} ${code} takes ${line.seconds} seconds`);
      assert.ok(fs.statSync(`public${line.file}`).size > 4000, line.file);
    }
});

test("every situation has an opener that tells nobody to do anything", () => {
  assert.deepEqual(Object.keys(OPENERS).sort(), Object.keys(SITUATIONS).sort());
  for (const id of [...Object.values(OPENERS), ...CHECK_FIRST]) assert.ok(LINES[id].opener && !Object.keys(LINES[id].want).length, id);
  for (const id of CHECK_FIRST) assert.ok(!Object.values(OPENERS).includes(id), `${id} is only true after somebody looked`);
});

test("no ready line has a word that sounds like danger, or a “not” that noise could swallow", () => {
  for (const [id, line] of Object.entries(LINES))
    for (const [code, { text }] of Object.entries(line.in) as [string, { text: string }][]) {
      if (!id.startsWith("fire")) assert.deepEqual(soundsLikeDanger(text, code), [], `${id} ${code}`);
      assert.doesNotMatch(text, NOT, `${id} ${code}`);
    }
});

test("words that sound like danger are found", () => {
  assert.equal(soundsLikeDanger("सब लोग आगे बढ़ें", "hi-IN")[0].heard, "aag, fire");
  assert.equal(soundsLikeDanger("গলিতে হাঁটুন")[0].heard, "guli, bullet");
  assert.equal(soundsLikeDanger("Please use the fire exit.").length, 1);
  assert.deepEqual(soundsLikeDanger("Please stop where you are."), []);
  assert.match("अंदर न आएँ", NOT);
  assert.doesNotMatch("सब लोग रुक जाएँ", NOT);
});
