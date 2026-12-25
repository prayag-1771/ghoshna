/** Places people gather in, described by the few measurements an organiser can take with a tape. */
import { Ground, type Rect, type Route } from "./ground.ts";

/** Something people in one part of the crowd could do. */
export interface Option {
  id: string;
  /** What a person standing there would say they are doing. */
  text: string;
  /** Where they walk to. Null means they stand still. */
  goal: string | null;
}

export interface Area {
  id: string;
  name: string;
  rects: Rect[];
  /** Told to the language model, so that it can put itself in their shoes. */
  where: string;
  doing: string;
  options: Option[];
}

export interface Gate {
  id: string;
  name: string;
  rect: Rect;
  /** Metres. */
  width: number;
}

export interface Place {
  id: string;
  kind: "pandal" | "bridge";
  name: string;
  w: number;
  h: number;
  open: Rect[];
  stairs: Rect[];
  areas: Area[];
  goals: Record<string, Rect>;
  /** Goals where people have left and are out of danger. */
  exits: string[];
  gates: Gate[];
  /** Who is there when the run starts, and where they are heading. */
  crowd: { rect: Rect; count: number; goal: string | null }[];
  arrivals: { rect: Rect; perMinute: number; goal: string }[];
  /** People who reach this spot have arrived, and stand and look. */
  arrive?: { goal: string; y: number };
  loudspeakers: { x: number; y: number }[];
}

export interface PandalSizes {
  /** Metres. */
  lane: number;
  gate: number;
  passage: number;
  hallWidth: number;
  hallDepth: number;
  exit: number;
  /** People. */
  inside: number;
  waiting: number;
  perMinute: number;
}

/** The smallest and the largest that make sense, and that the simulation can handle. */
export const LIMITS: Record<keyof PandalSizes, [number, number]> = {
  lane: [2.5, 14],
  gate: [1.2, 8],
  passage: [2, 25],
  hallWidth: [8, 40],
  hallDepth: [6, 30],
  exit: [0.9, 8],
  inside: [20, 900],
  waiting: [0, 1200],
  perMinute: [0, 240],
};
export const SIZES = Object.keys(LIMITS) as (keyof PandalSizes)[];
export const fits = (size: keyof PandalSizes, value: number) => value >= LIMITS[size][0] && value <= LIMITS[size][1];

export const PANDAL: PandalSizes = {
  lane: 6,
  gate: 3,
  passage: 12,
  hallWidth: 20,
  hallDepth: 14,
  exit: 2.5,
  inside: 380,
  waiting: 700,
  perMinute: 90,
};

/** A hall behind a lane: one way in, one way out, and a line of people outside. */
export function pandal(s: PandalSizes = PANDAL, name = "Pandal in a lane"): Place {
  const line = 36; // metres of lane before the gate
  const top = 2;
  const lane = top + s.lane;
  const hallTop = lane + s.passage;
  const hallLeft = line + s.gate / 2 - s.hallWidth * 0.48;
  const hallRight = hallLeft + s.hallWidth;
  const hallBottom = hallTop + s.hallDepth;
  const wayOut = hallRight + 8;
  const w = wayOut + s.exit + 6;
  const gate: Rect = { x0: line, y0: lane - 0.1, x1: line + s.gate, y1: hallTop + 0.1 };
  const outside: Rect = { x0: wayOut, y0: lane - 0.1, x1: wayOut + s.exit, y1: hallTop + s.hallDepth * 0.45 + s.exit };
  const front: Rect = { x0: line - 14, y0: top, x1: line + s.gate, y1: lane };
  const tail: Rect = { x0: 0, y0: top, x1: line - 14, y1: lane };
  const hall: Rect = { x0: hallLeft, y0: hallTop, x1: hallRight, y1: hallBottom };
  const on = { id: "on", text: "Keep pushing forward to get in", goal: "stage" };
  const stop = { id: "stop", text: "Stop where I am and wait", goal: null };
  const back = { id: "back", text: "Turn round and walk back to the main road", goal: "road" };
  return {
    id: "pandal",
    kind: "pandal",
    name,
    w,
    h: hallBottom + 2,
    open: [
      { x0: 0, y0: top, x1: w, y1: lane },
      gate,
      hall,
      { x0: hallRight - 0.1, y0: hallTop + s.hallDepth * 0.45, x1: wayOut + s.exit, y1: hallTop + s.hallDepth * 0.45 + s.exit },
      outside,
    ],
    stairs: [],
    areas: [
      {
        id: "hall",
        name: "Inside the hall",
        rects: [hall],
        where: "inside the pandal hall, under the roof",
        doing: "standing and looking at the decorations",
        options: [
          { id: "stay", text: "Stay where I am inside the hall", goal: null },
          { id: "out", text: "Leave through the way out", goal: "out" },
          { id: "in", text: "Leave through the way in, the way I came", goal: "road" },
        ],
      },
      {
        id: "passage",
        name: "In the way in",
        rects: [gate],
        where: "past the gate already, in the narrow way that leads into the hall",
        doing: "moving slowly towards the hall",
        options: [on, stop, { id: "back", text: "Turn round and go back out through the gate", goal: "road" }],
      },
      {
        id: "front",
        name: "In the lane, near the gate",
        rects: [front],
        where: "outside in the lane, close to the gate",
        doing: "waiting to go in",
        options: [on, stop, back, { id: "past", text: "Walk on along the lane, past the gate and away", goal: "far" }],
      },
      {
        id: "tail",
        name: "At the end of the line",
        rects: [tail],
        where: "outside in the lane, at the end of the line, near the main road",
        doing: "waiting to go in",
        options: [on, stop, back],
      },
    ],
    goals: {
      stage: { x0: hallLeft + s.hallWidth * 0.2, y0: hallBottom - 3.5, x1: hallRight - s.hallWidth * 0.2, y1: hallBottom - 0.6 },
      out: { x0: w - 1, y0: top, x1: w, y1: lane },
      far: { x0: w - 1, y0: top, x1: w, y1: lane },
      road: { x0: 0, y0: top, x1: 1, y1: lane },
    },
    exits: ["out", "far", "road"],
    gates: [
      { id: "way-in", name: "Way in", rect: gate, width: s.gate },
      { id: "way-out", name: "Way out", rect: outside, width: s.exit },
    ],
    crowd: [
      { rect: hall, count: s.inside, goal: null },
      { rect: { x0: 1.5, y0: top, x1: line, y1: lane }, count: s.waiting, goal: "stage" },
    ],
    arrivals: [{ rect: { x0: 0.6, y0: top, x1: 1.6, y1: lane }, perMinute: s.perMinute, goal: "stage" }],
    arrive: { goal: "stage", y: hallTop + s.hallDepth * 0.5 },
    loudspeakers: [
      { x: line - 1.2, y: lane + 0.6 },
      { x: 10, y: lane + 0.6 },
      { x: hallLeft + 0.8, y: hallTop + 0.8 },
    ],
  };
}

/** The grid and the ways through it. Building it takes a moment, so keep it. */
export interface Built {
  place: Place;
  ground: Ground;
  goals: string[];
  routes: Route[];
}

export function build(place: Place, blocked: string[] = []): Built {
  const ground = new Ground(place.w, place.h, 0.2).open(...place.open).stairs(...place.stairs).ready();
  const goals = Object.keys(place.goals);
  const routes = goals.map((g) => ground.route(place.goals[g]));
  // People don't know that a gate is blocked, so they still head for it.
  const shut = place.gates.filter((g) => blocked.includes(g.id));
  if (shut.length) {
    for (const { rect } of shut) {
      const y = (rect.y0 + rect.y1) / 2;
      ground.close({ ...rect, y0: y, y1: y + 0.6 });
    }
    ground.ready();
  }
  return { place, ground, goals, routes };
}

export const areaAt = (place: Place, x: number, y: number) =>
  place.areas.findIndex((a) => a.rects.some((r) => x >= r.x0 && x < r.x1 && y >= r.y0 && y < r.y1));

export const peopleIn = (place: Place) => place.crowd.reduce((sum, c) => sum + c.count, 0);
