/**
 * The two experiments our crowd has to pass before anyone should believe it:
 * how fast people walk when it gets crowded, and how many get through a door.
 */
import { CALM, Crowd, PRESSED, RIGHT, STAND } from "./crowd.ts";
import { Ground } from "./ground.ts";

/** Walking speed measured at each density: Weidmann's summary of 25 studies (1993). */
export const measuredSpeed = (density: number) => 1.34 * (1 - Math.exp(-1.913 * (1 / density - 1 / 5.4)));
/** People per second through a door this wide: Seyfried and others (2009). */
export const measuredFlow = (width: number) => 1.9 * width;

export function speedAt(density: number, seed = 7) {
  const length = 24;
  const width = 4;
  const ground = new Ground(length, width + 1, 0.1, true).open({ x0: 0, y0: 0.5, x1: length, y1: width + 0.5 }).ready();
  const n = Math.round(density * length * width);
  const crowd = new Crowd(ground, [], n, seed);
  const rows = Math.max(1, Math.round(Math.sqrt((n * width) / length)));
  const each = Math.ceil(n / rows);
  for (let i = 0; i < n; i++)
    crowd.add({
      x: ((((i % each) + (Math.floor(i / each) % 2) * 0.5 + 0.2 * crowd.roll()) * length) / each) % length,
      y: 0.5 + ((Math.floor(i / each) + 0.5) * width) / rows,
      goal: RIGHT,
      size: CALM,
    });
  let sum = 0;
  let count = 0;
  for (let k = 0; k < 700; k++) {
    crowd.step(0.05);
    if (k < 350) continue;
    for (let i = 0; i < n; i++) sum += crowd.vx[i];
    count += n;
  }
  return sum / count;
}

export function flowThrough(width: number, seed = 3, people = 180) {
  const ground = new Ground(16, 9, 0.1)
    .open({ x0: 0.5, y0: 0.5, x1: 9, y1: 8.5 }, { x0: 8.9, y0: 4.5 - width / 2, x1: 11.8, y1: 4.5 + width / 2 }, { x0: 11.7, y0: 0.5, x1: 15.5, y1: 8.5 })
    .ready();
  const crowd = new Crowd(ground, [ground.route({ x0: 14.9, y0: 0.5, x1: 15.5, y1: 8.5 })], people, seed);
  for (let i = 0; i < people; i++) crowd.add({ x: 1 + crowd.roll() * 7, y: 1 + crowd.roll() * 7, goal: STAND, size: PRESSED });
  for (let k = 0; k < 80; k++) crowd.step(0.05);
  crowd.goal.fill(0, 0, people);
  const times: number[] = [];
  const through = new Set<number>();
  for (let k = 0; k < 5000 && crowd.n; k++) {
    crowd.step(0.05);
    for (let i = crowd.n - 1; i >= 0; i--) {
      if (crowd.x[i] >= 9.4 && !through.has(crowd.id[i])) {
        through.add(crowd.id[i]);
        times.push(crowd.t);
      }
      if (crowd.left(i) < 0.5) crowd.remove(i);
    }
  }
  if (times.length < people * 0.95) return NaN;
  const a = Math.floor(times.length * 0.2);
  const b = Math.floor(times.length * 0.8);
  return (b - a) / (times[b] - times[a]);
}
