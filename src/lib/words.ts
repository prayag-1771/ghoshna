/** From words to what the simulated crowd does, and from results back to words. */
import type { Checked } from "../sim/check.ts";
import { speechFor, type Instruction } from "../sim/instructions.ts";
import type { Place } from "../sim/place.ts";
import { FINE } from "../sim/room.ts";
import type { Said, Speech } from "../sim/run.ts";
import { LINES, OPENERS, type ReadyLine } from "../voice/lines.ts";
import type { Understood } from "../voice/types.ts";
import { say } from "./ask.ts";
import { language, secondsFor } from "./languages.ts";
import type { Tongue } from "./places.ts";

/** Share of a crowd that catches what a loudspeaker says over the noise. */
export const HEARD = 0.9;

/** What somebody typed or said, in one language. */
export function speechFrom(text: string, code: string, { groups, hurry }: Understood, tongues: Tongue[]): Speech {
  const seconds = secondsFor(text, code);
  const share = tongues.find((t) => t.code === code)?.share ?? 0.05;
  return { groups, hurry, seconds, reach: HEARD, tongues: [{ share, seconds }] };
}

const PAUSE = 0.5; // seconds between two lines

/** A whole announcement in one language: what is going on, then who should do what. */
export interface Spoken {
  code: string;
  lines: ReadyLine[];
  text: string;
  seconds: number;
}

/**
 * Whom to speak to first. Seconds count, so it is the group where the trouble starts: the lane when it
 * pushes in from the rain, the hall when people in there start to run. Compared in bench/order.ts.
 */
const FIRST: Record<string, string[]> = {
  rain: ["lane", "hall", "passage"],
  full: ["lane", "hall", "passage"],
  rumour: ["hall", "passage", "lane"],
  dark: ["hall", "passage", "lane"],
  fire: ["hall", "lane", "passage"],
};
const inOrder = ({ parts }: Instruction, situation: string) => FIRST[situation].flatMap((who) => parts.filter((p) => p.id.startsWith(`${who}.`)));

/** The ready lines that make up an announcement, in one language. Null if one of them is missing. */
export function spokenIn(instruction: Instruction, code: string, situation: string, opener: string | undefined = OPENERS[situation]): Spoken | null {
  const ids = [...(opener ? [opener] : []), ...inOrder(instruction, situation).map((p) => p.id)];
  const lines = ids.flatMap((id) => LINES[id]?.in[code] ?? []);
  if (!instruction.parts.length || lines.length < ids.length) return null;
  return { code, lines, text: lines.map((l) => l.text).join(" "), seconds: lines.reduce((s, l) => s + l.seconds + PAUSE, 0) };
}

export const spokenInAll = (instruction: Instruction, tongues: Tongue[], situation: string, opener?: string) =>
  tongues.flatMap((t) => spokenIn(instruction, t.code, situation, opener) ?? []);

/** What to play, in order. A line without a recording is spoken by the server. */
export const soundsOf = (spoken: Spoken[]) => spoken.flatMap(({ code, lines }) => lines.map((l) => l.file ?? (() => say(l.text, code))));

/** Which groups a line is meant for. */
const wantOf = (line: ReadyLine) => Object.values(LINES).find((i) => Object.values(i.in).includes(line))?.want ?? {};

/** Lines are played one after another. Each group follows the line that is meant for it, and is only a little moved by the rest. */
function heardTogether(lines: ReadyLine[]): Speech["groups"] {
  const all = lines.map((l) => ({ groups: l.groups, want: wantOf(l) }));
  return Object.fromEntries(
    Object.keys(all[0].groups).map((area) => {
      const meant = all.filter((l) => l.want[area]);
      const heard = (meant.length ? meant : all).map((l) => l.groups[area]);
      return [area, Object.fromEntries(Object.keys(heard[0]).map((o) => [o, heard.reduce((s, g) => s + (g[o] ?? 0), 0) / heard.length]))];
    }),
  );
}

/** For each group, the second at which the line meant for it is over. */
function ends(lines: ReadyLine[]) {
  const until: Record<string, number> = {};
  let second = 0;
  for (const line of lines) {
    second += line.seconds + PAUSE;
    for (const area of Object.keys(wantOf(line))) until[area] ??= second - PAUSE;
  }
  return until;
}

/** An instruction as it will really be said: once in every language of this crowd. */
export function speechOf(instruction: Instruction, tongues: Tongue[], situation: string): Speech | null {
  const plain = speechFor(instruction);
  if (!plain) return null;
  const spoken = tongues.map(({ code, share }): Said => {
    const said = spokenIn(instruction, code, situation);
    return said ? { share, seconds: said.seconds, until: ends(said.lines) } : { share, seconds: instruction.parts.length * 5 };
  });
  // What these lines make people do in the first language, as measured, instead of the perfect case.
  const first = tongues[0] && spokenIn(instruction, tongues[0].code, situation);
  if (first) plain.groups = heardTogether(first.lines);
  return { ...plain, reach: HEARD, tongues: spoken.length ? spoken : undefined, seconds: spoken.reduce((s, t) => s + t.seconds, 0) || plain.seconds };
}

/** The same in plain English, for the organiser. */
export const meaning = (instruction: Instruction) => (instruction.parts.length ? `${instruction.parts.map((p) => p.text).join(". ")}.` : "Say nothing.");

export const total = (c: Pick<Checked, "score">) => c.score.crushed + c.score.inside;

export type Verdict = "worse" | "same" | "better" | "safe";

/** Words are judged against saying nothing, on the worst run of each. */
export function verdict(yours: Checked, silence: Checked): Verdict {
  const [mine, none] = [total(yours), total(silence)];
  const close = Math.max(8, none * 0.12);
  if (mine > none + close) return "worse";
  if (mine <= FINE) return "safe";
  return mine < none - close ? "better" : "same";
}

const joined = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`);

/** Why it went the way it did, from what people did and where it got tight. */
export function reason({ speech, shown }: Checked, place: Place): string[] {
  if (!speech) return ["Nobody tells the lane to stop, so people keep pushing towards the hall."];
  const share = (area: string, option: string) => speech.groups[area]?.[option] ?? 0;
  const against = Math.max(share("hall", "in"), share("passage", "back"));
  const pushing = 1 - Math.max(share("front", "stop"), share("front", "past"), share("front", "back"));
  const told = Object.values(speech.groups).some((g) => Object.entries(g).some(([id, p]) => id !== "same" && id !== "on" && p > 0.4));
  const reasons: string[] = [];
  if (against > 0.2 && pushing > 0.5) reasons.push("People inside head back through the way in, while the lane still pushes forward. The two meet in the narrowest spot.");
  if (speech.hurry > 0.55) reasons.push("It makes people run. People who run keep less distance, and others run after them.");
  if (!told) reasons.push("It doesn't tell anyone where to go or where to stop, so almost everybody carries on as before.");
  else if (pushing > 0.5 && share("tail", "on") + share("tail", "same") > 0.5 && against <= 0.2)
    reasons.push("Nobody tells the lane to stop, so more people keep arriving at the gate.");
  const reach = speech.tongues?.[0]?.share ?? 1;
  if (reach < 0.5) reasons.push("Most of this crowd doesn't understand the language.");
  const area = place.areas.find((a) => a.id === shown.where);
  if (!reasons.length && shown.crushed > 0 && area) reasons.push(`It gets too tight ${PLACES[area.id] ?? area.name.toLowerCase()}.`);
  if (!reasons.length) reasons.push(`It tells ${joined(Object.entries(speech.groups).filter(([, g]) => 1 - (g.same ?? 0) - (g.on ?? 0) > 0.5).map(([id]) => WHO[id] ?? id))} what to do, and leaves nobody in the way of the others.`);
  return reasons;
}

export const PLACES: Record<string, string> = {
  hall: "inside the hall",
  passage: "in the way in",
  front: "in the lane, in front of the gate",
  tail: "at the end of the line",
};
const WHO: Record<string, string> = { hall: "the hall", passage: "the way in", front: "the lane", tail: "the end of the line" };

/** Hindi first, then Bengali… as a list that can be read out. */
export const languageNames = (tongues: Tongue[]) => joined(tongues.map((t) => language(t.code).name));
