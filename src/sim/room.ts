/** How full a place can be before it gets dangerous when nobody says a word. */
import type { Place } from "./place.ts";

/** People caught in a crush, for smaller and larger crowds in the same place. */
export interface Room {
  people: number[];
  rain: number[];
  rumour: number[];
}

/** Compared with the crowd that was entered. */
export const FILLS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2];

/** This many caught in a crowd of hundreds still counts as nobody. */
export const FINE = 3;

export const peopleIn = (place: Place) => place.crowd.reduce((sum, c) => sum + c.count, 0);

export const filled = (place: Place, part: number): Place => ({
  ...place,
  crowd: place.crowd.map((c) => ({ ...c, count: Math.round(c.count * part) })),
  arrivals: place.arrivals.map((a) => ({ ...a, perMinute: a.perMinute * part })),
});

/** `caught` runs one crowd through one situation in silence. Two random crowds each, and the worse one counts. */
export async function roomIn(place: Place, caught: (place: Place, situation: string, seed: number) => number | Promise<number>): Promise<Room> {
  const crowds = FILLS.map((part) => filled(place, part));
  const row = (situation: string) => Promise.all(crowds.map(async (crowd) => Math.max(...(await Promise.all([1, 2].map((seed) => caught(crowd, situation, seed)))))));
  const [rain, rumour] = await Promise.all([row("rain"), row("rumour")]);
  return { people: crowds.map(peopleIn), rain, rumour };
}

/** Which crowd is the largest that comes through both, together with every smaller one. -1 if even the smallest doesn't. */
export function closeAt({ rain, rumour }: Room) {
  const bad = rain.findIndex((n, k) => Math.max(n, rumour[k]) > FINE);
  return bad < 0 ? rain.length - 1 : bad - 1;
}
