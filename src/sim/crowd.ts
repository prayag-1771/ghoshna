/**
 * How people move. Everyone heads for where they want to go, keeps a gap to the
 * person in front, steps aside, and never walks through anyone (the
 * collision-free speed model). `size` is the room a person takes up in metres
 * and `gap` the seconds they keep to the person in front: calm people keep more
 * room, and people who press forward keep less.
 */
import { Ground, type Route } from "./ground.ts";

export const CALM = 0.4;
export const PRESSED = 0.3;
export const GAP = 0.6;
/** Special targets: stand still, or walk right without end (for the lab tests). */
export const STAND = -1;
export const RIGHT = -2;

const REACH = 1.2; // nobody reacts to people further away than this
const PUSH = 5; // how strongly people turn away from each other
const FADE = 0.1; // and how fast that fades with distance, in metres
const NOTICE = 0.5; // beyond this gap it is too weak to matter

/** That push for every gap from -0.5 to 0.5 m, worked out once. */
const STEPS = 512;
const push = new Float32Array(STEPS + 1);
for (let k = 0; k <= STEPS; k++) push[k] = PUSH * Math.exp(-((k / STEPS) * 2 * NOTICE - NOTICE) / FADE);

export interface Dice {
  (): number;
  /** Reads the state, or sets it. */
  state(to?: number): number;
}

/** Random numbers that repeat for the same seed. */
export function dice(seed: number): Dice {
  let s = seed >>> 0 || 1;
  const roll = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Object.assign(roll, { state: (to?: number) => (to === undefined ? s : (s = to)) });
}
export const bell = (roll: () => number) => Math.sqrt(-2 * Math.log(1 - roll())) * Math.cos(2 * Math.PI * roll());

export interface Person {
  x: number;
  y: number;
  goal: number;
  speed?: number;
  size?: number;
}

const FLOATS = ["x", "y", "vx", "vy", "speed", "size", "tight"] as const;

export class Crowd {
  readonly ground: Ground;
  readonly routes: Route[];
  readonly roll: Dice;
  n = 0;
  t = 0;
  /** People added so far. Everyone keeps their number for the whole run. */
  made = 0;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  /** Speed they like to walk at, in m/s. */
  speed: Float32Array;
  size: Float32Array;
  /** People per square metre around them, updated by `measure()`. */
  tight: Float32Array;
  goal: Int16Array;
  id: Int32Array;

  private gx: number;
  private gy: number;
  private first: Int32Array;
  private order: Int32Array;
  private cellOf: Int32Array;
  private sx: Float32Array;
  private sy: Float32Array;
  private nxs = new Float32Array(1024);
  private nys = new Float32Array(1024);
  private gaps = new Float32Array(1024);

  constructor(ground: Ground, routes: Route[], max: number, seed = 1) {
    this.ground = ground;
    this.routes = routes;
    this.roll = dice(seed);
    const floats = () => new Float32Array(max);
    this.x = floats();
    this.y = floats();
    this.vx = floats();
    this.vy = floats();
    this.speed = floats();
    this.size = floats();
    this.tight = floats();
    this.goal = new Int16Array(max);
    this.id = new Int32Array(max);
    this.gx = Math.max(1, ground.endless ? Math.floor(ground.w / REACH) : Math.ceil(ground.w / REACH));
    this.gy = Math.ceil(ground.h / REACH);
    this.first = new Int32Array(this.gx * this.gy + 1);
    this.order = new Int32Array(max);
    this.cellOf = new Int32Array(max);
    this.sx = floats();
    this.sy = floats();
  }

  /** Another crowd in exactly the same state, so that many announcements can start from one moment. */
  copy() {
    const twin = new Crowd(this.ground, this.routes, this.x.length, 1);
    for (const key of FLOATS) twin[key].set(this[key]);
    twin.goal.set(this.goal);
    twin.id.set(this.id);
    twin.n = this.n;
    twin.t = this.t;
    twin.made = this.made;
    twin.roll.state(this.roll.state());
    return twin;
  }

  /** Walking speeds spread the way measured ones do: 1.34 m/s on average. */
  pace() {
    return Math.max(0.7, 1.34 + 0.26 * bell(this.roll));
  }

  add({ x, y, goal, speed = this.pace(), size = CALM }: Person) {
    if (this.n >= this.x.length) return -1;
    const i = this.n++;
    this.x[i] = x;
    this.y[i] = y;
    this.goal[i] = goal;
    this.speed[i] = speed;
    this.size[i] = size;
    this.vx[i] = this.vy[i] = this.tight[i] = 0;
    this.id[i] = this.made++;
    return i;
  }

  remove(i: number) {
    const last = --this.n;
    if (i === last) return;
    for (const key of FLOATS) this[key][i] = this[key][last];
    this.goal[i] = this.goal[last];
    this.id[i] = this.id[last];
  }

  /** Metres left to the target of person i, or Infinity if they have none. */
  left(i: number) {
    const g = this.goal[i];
    if (g < 0) return Infinity;
    const { cell, nx, ny } = this.ground;
    const a = Math.min(nx - 1, Math.max(0, (this.x[i] / cell) | 0));
    const b = Math.min(ny - 1, Math.max(0, (this.y[i] / cell) | 0));
    return this.routes[g].far[b * nx + a];
  }

  /** Sorts people into squares so that neighbours are found quickly. */
  private sort() {
    const { n, x, y, gx, gy, first, order, cellOf, sx, sy, ground } = this;
    const w = ground.endless ? ground.w / gx : REACH;
    first.fill(0);
    for (let i = 0; i < n; i++) {
      const c = Math.min(gy - 1, Math.max(0, (y[i] / REACH) | 0)) * gx + Math.min(gx - 1, Math.max(0, (x[i] / w) | 0));
      cellOf[i] = c;
      first[c + 1]++;
    }
    for (let c = 1; c < first.length; c++) first[c] += first[c - 1];
    for (let i = n - 1; i >= 0; i--) order[--first[cellOf[i] + 1]] = i;
    // The line above leaves first[c + 1] at the start of square c, so shift it back.
    for (let c = 0; c < first.length - 1; c++) first[c] = first[c + 1];
    first[first.length - 1] = n;
    for (let k = 0; k < n; k++) {
      sx[k] = x[order[k]];
      sy[k] = y[order[k]];
    }
  }

  /** Somebody standing near person i, picked at random, or -1. Call it right after `measure()`. */
  nearby(i: number) {
    const { gx, gy, first, order, cellOf } = this;
    const c0 = cellOf[i] % gx;
    const r0 = (cellOf[i] / gx) | 0;
    const left = Math.max(0, c0 - 1);
    const right = Math.min(gx - 1, c0 + 1);
    let all = 0;
    for (let r = Math.max(0, r0 - 1); r <= Math.min(gy - 1, r0 + 1); r++) all += first[r * gx + right + 1] - first[r * gx + left];
    let pick = Math.floor(this.roll() * all);
    for (let r = Math.max(0, r0 - 1); r <= Math.min(gy - 1, r0 + 1); r++) {
      const from = first[r * gx + left];
      const here = first[r * gx + right + 1] - from;
      if (pick < here) return order[from + pick] === i ? -1 : order[from + pick];
      pick -= here;
    }
    return -1;
  }

  step(dt: number) {
    this.sort();
    const { n, x, y, vx, vy, speed, size, goal, gx, gy, first, order, cellOf, sx, sy, nxs, nys, gaps, routes, ground } = this;
    const { cell, nx, ny, wall, pace, endless, w: width } = ground;

    for (let i = 0; i < n; i++) {
      const xi = x[i];
      const yi = y[i];
      const li = size[i];
      const at = Math.min(ny - 1, Math.max(0, (yi / cell) | 0)) * nx + Math.min(nx - 1, Math.max(0, (xi / cell) | 0));
      const g = goal[i];
      let ex = 0;
      let ey = 0;
      if (g >= 0) {
        ex = routes[g].dx[at];
        ey = routes[g].dy[at];
      } else if (g === RIGHT) ex = 1;

      // Turn away from the walls and from everyone who is close.
      let rx = 0;
      let ry = 0;
      const dw = wall.far[at];
      if (dw < 0.5) {
        const f = PUSH * Math.exp((0.15 - dw) / 0.05);
        rx = f * wall.dx[at];
        ry = f * wall.dy[at];
      }
      let near = 0;
      const c0 = cellOf[i] % gx;
      const r0 = (cellOf[i] / gx) | 0;
      const far = li + NOTICE;
      const r1 = r0 + 1 < gy ? r0 + 1 : r0;
      for (let r = r0 > 0 ? r0 - 1 : 0; r <= r1; r++)
        for (let part = endless ? 0 : 1; part < (endless ? 3 : 2); part++) {
          // Squares next to each other in a row are next to each other in the list.
          let from = part === 1 ? (c0 > 0 ? c0 - 1 : 0) : part === 0 ? gx - 1 : 0;
          let to = part === 1 ? (c0 + 1 < gx ? c0 + 1 : c0) : from;
          let shift = 0;
          if (part === 0) {
            if (c0 !== 0) continue;
            shift = -width;
          } else if (part === 2) {
            if (c0 !== gx - 1) continue;
            shift = width;
          }
          from += r * gx;
          to += r * gx;
          for (let k = first[from], end = first[to + 1]; k < end; k++) {
            const dx = xi - sx[k] - shift;
            const dy = yi - sy[k];
            const d2 = dx * dx + dy * dy;
            if (d2 > REACH * REACH || order[k] === i || near >= 1024) continue;
            const d = Math.sqrt(d2) + 1e-6;
            const ux = dx / d;
            const uy = dy / d;
            nxs[near] = ux;
            nys[near] = uy;
            gaps[near++] = d;
            if (d < far) {
              const gap = d - li;
              const f = push[gap <= -NOTICE ? 0 : ((gap + NOTICE) * (STEPS / (2 * NOTICE))) | 0];
              rx += f * ux;
              ry += f * uy;
            }
          }
        }

      let dx = ex + rx;
      let dy = ey + ry;
      const m = Math.sqrt(dx * dx + dy * dy);
      const still = g === STAND;
      if (m < 1e-6 || (still && m < 0.4)) {
        vx[i] = vy[i] = 0;
        continue;
      }
      dx /= m;
      dy /= m;
      const like = still ? 0.35 : speed[i] * pace[at];
      let v = Math.min(like, room(dx, dy, near, nxs, nys, gaps, li));

      // Somebody slow is in the way and there is space next to them: walk round.
      if (!still && v < 0.8 * like && near < 5) {
        let best = v * (dx * ex + dy * ey);
        const bx = dx;
        const by = dy;
        for (let k = 0; k < 4; k++) {
          const a = (k & 1 ? -1 : 1) * (k < 2 ? 0.45 : 0.9);
          const cos = Math.cos(a);
          const sin = Math.sin(a);
          const tx = bx * cos - by * sin;
          const ty = bx * sin + by * cos;
          if (dw < 0.45 && tx * wall.dx[at] + ty * wall.dy[at] < 0) continue;
          const tv = Math.min(like, room(tx, ty, near, nxs, nys, gaps, li));
          const gain = tv * (tx * ex + ty * ey);
          if (gain > best + 0.05) {
            best = gain;
            v = tv;
            dx = tx;
            dy = ty;
          }
        }
      }
      vx[i] = dx * v;
      vy[i] = dy * v;
    }

    for (let i = 0; i < n; i++) {
      let px = x[i] + vx[i] * dt;
      let py = y[i] + vy[i] * dt;
      if (endless) px = (px + width) % width;
      const at = Math.min(ny - 1, Math.max(0, (py / cell) | 0)) * nx + Math.min(nx - 1, Math.max(0, (px / cell) | 0));
      if (ground.solid[at]) {
        // Slide along the wall instead of going through it.
        const ax = Math.min(ny - 1, Math.max(0, (y[i] / cell) | 0)) * nx + Math.min(nx - 1, Math.max(0, (px / cell) | 0));
        const ay = Math.min(ny - 1, Math.max(0, (py / cell) | 0)) * nx + Math.min(nx - 1, Math.max(0, (x[i] / cell) | 0));
        if (!ground.solid[ax]) py = y[i];
        else if (!ground.solid[ay]) px = x[i];
        else {
          px = x[i];
          py = y[i];
        }
      }
      x[i] = px;
      y[i] = py;
    }
    this.t += dt;
  }

  /** Counts the people within one metre of everyone, per square metre of open ground. */
  measure() {
    this.sort();
    const { n, x, y, gx, gy, first, cellOf, sx, sy, tight, ground } = this;
    const { cell, nx, ny, free, endless, w: width } = ground;
    for (let i = 0; i < n; i++) {
      let count = 0;
      const c0 = cellOf[i] % gx;
      const r0 = (cellOf[i] / gx) | 0;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(gy - 1, r0 + 1); r++)
        for (let q = c0 - 1; q <= c0 + 1; q++) {
          let c = q;
          let shift = 0;
          if (q < 0 || q >= gx) {
            if (!endless) continue;
            c = q < 0 ? q + gx : q - gx;
            shift = q < 0 ? -width : width;
          }
          for (let k = first[r * gx + c], end = first[r * gx + c + 1]; k < end; k++) {
            const dx = x[i] - sx[k] - shift;
            const dy = y[i] - sy[k];
            if (dx * dx + dy * dy <= 1) count++;
          }
        }
      const at = Math.min(ny - 1, (y[i] / cell) | 0) * nx + Math.min(nx - 1, (x[i] / cell) | 0);
      tight[i] = count / (Math.PI * Math.max(0.35, free[at]));
    }
  }
}

/** Metres free ahead in one direction, turned into the speed that keeps the gap. */
function room(dx: number, dy: number, near: number, nxs: Float32Array, nys: Float32Array, gaps: Float32Array, size: number) {
  let least = 1e9;
  for (let k = 0; k < near; k++) {
    const d = gaps[k];
    if (d >= least || dx * nxs[k] + dy * nys[k] >= 0) continue;
    if (Math.abs(dx * nys[k] - dy * nxs[k]) * d <= size) least = d;
  }
  return Math.max(0, (least - size) / GAP);
}
