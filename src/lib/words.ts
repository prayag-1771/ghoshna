/** From words to what the simulated crowd does, and from results back to words. */
import type { Checked } from "@/sim/check";
import { speechFor, type Instruction } from "@/sim/instructions";
import type { Place } from "@/sim/place";
import type { Speech } from "@/sim/run";
import { LINES, type ReadyLine } from "@/voice/lines";
import type { Understood } from "@/voice/types";
import { language, secondsFor } from "./languages";
import type { Tongue } from "./places";

/** Share of a crowd that catches what a loudspeaker says over the noise. */
export const HEARD = 0.9;

/** What somebody typed or said, in one language. */
export function speechFrom(text: string, code: string, { groups, hurry }: Understood, tongues: Tongue[]): Speech {
  const seconds = secondsFor(text, code);
  const share = tongues.find((t) => t.code === code)?.share ?? 0.05;
  return { groups, hurry, seconds, reach: HEARD, tongues: [{ share, seconds }] };
}

/** The recorded lines that make up an instruction, in one language. Null if one is missing. */
export function linesFor(instruction: Instruction, code: string): ReadyLine[] | null {
  const lines = instruction.parts.map((p) => LINES[p.id]?.in[code]);
  return lines.every((l) => l !== undefined) ? (lines as ReadyLine[]) : null;
}

const pause = 0.6; // seconds between two lines

/** An instruction as it will really be said: once in every language of this crowd. */
export function speechOf(instruction: Instruction, tongues: Tongue[]): Speech | null {
  const plain = speechFor(instruction);
  if (!plain) return null;
  const spoken = tongues.flatMap(({ code, share }) => {
    const lines = linesFor(instruction, code);
    return [{ share, seconds: lines ? lines.reduce((s, l) => s + l.seconds + pause, 0) : instruction.parts.length * 5 }];
  });
  // What the first language makes people do, as measured, instead of the perfect case.
  const first = tongues.length ? linesFor(instruction, tongues[0].code) : null;
  if (first) {
    plain.groups = {};
    instruction.parts.forEach((part, k) => {
      for (const area of Object.keys(part.groups)) plain.groups[area] = first[k].groups[area] ?? part.groups[area];
    });
  }
  return { ...plain, reach: HEARD, tongues: spoken.length ? spoken : undefined, seconds: spoken.reduce((s, t) => s + t.seconds, 0) || plain.seconds };
}

export const total = (c: Pick<Checked, "score">) => c.score.crushed + c.score.inside;

export type Verdict = "worse" | "same" | "better" | "safe";

/** Words are judged against saying nothing, on the worst run of each. */
export function verdict(yours: Checked, silence: Checked): Verdict {
  const [mine, none] = [total(yours), total(silence)];
  const close = Math.max(8, none * 0.12);
  if (mine > none + close) return "worse";
  if (mine <= 3) return "safe";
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
