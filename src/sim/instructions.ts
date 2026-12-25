/** Every instruction worth trying: what to tell the lane, the way in, and the hall. */
import type { Place } from "./place.ts";
import type { Situation } from "./situation.ts";
import type { Speech } from "./run.ts";

/** One thing you can ask of one part of the crowd. The id names a ready line. */
export interface Part {
  id: string;
  /** Short, for lists and for the search wall. */
  text: string;
  groups: Speech["groups"];
  nearestFirst?: boolean;
}

export const PARTS: Record<string, Part[]> = {
  lane: [
    { id: "lane.stop", text: "Lane: stop where you are", groups: { front: { stop: 1 }, tail: { stop: 1 } } },
    { id: "lane.back", text: "End of the line: go back to the main road", groups: { tail: { back: 1 } } },
    { id: "lane.past", text: "Lane: walk on past the gate", groups: { front: { past: 1 } } },
  ],
  hall: [
    { id: "hall.stay", text: "Hall: stay where you are", groups: { hall: { stay: 1 } } },
    { id: "hall.out", text: "Hall: leave by the way out", groups: { hall: { out: 1 } } },
    { id: "hall.outRowByRow", text: "Hall: leave, nearest to the way out first", groups: { hall: { out: 1 } }, nearestFirst: true },
  ],
  passage: [
    { id: "passage.on", text: "Way in: walk on into the hall", groups: { passage: { on: 1 } } },
    { id: "passage.back", text: "Way in: go back out through the gate", groups: { passage: { back: 1 } } },
  ],
};

export interface Instruction {
  /** Ids of its parts, joined with a plus. Empty for saying nothing. */
  id: string;
  parts: Part[];
}

/** Nothing, every single instruction, and every sensible way to put them together. */
export function instructions(place: Place, situation: Situation): Instruction[] {
  const known = new Set(place.areas.map((a) => a.id));
  const mustLeave = new Set(situation.leave ?? []);
  const [lane, hall, passage] = Object.values(PARTS).map((parts): Part[][] => [
    [],
    ...parts
      .filter((p) => {
        // Nobody is ever told to stay in, or walk into, a place that has to be emptied.
        if (mustLeave.has("hall") && (p.id === "hall.stay" || p.id === "passage.on")) return false;
        return Object.keys(p.groups).every((a) => known.has(a));
      })
      .map((p) => [p]),
  ]);
  // Emptying the lane takes both: the front walks on, the end turns back.
  lane.push(lane.flat().filter((p) => p.id === "lane.past" || p.id === "lane.back").reverse());
  return lane
    .flatMap((a) => hall.flatMap((b) => passage.map((c) => [...a, ...b, ...c])))
    .map((parts) => ({ id: parts.map((p) => p.id).join("+"), parts }))
    .sort((a, b) => a.parts.length - b.parts.length);
}

/** The announcement that asks for all of this at once. */
export function speechFor({ parts }: Instruction, seconds = 5, reach = 0.9): Speech | null {
  if (!parts.length) return null;
  return {
    groups: Object.assign({}, ...parts.map((p) => p.groups)),
    hurry: 0,
    seconds: seconds * parts.length,
    reach,
    nearestFirst: parts.some((p) => p.nearestFirst),
  };
}
