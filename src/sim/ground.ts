/**
 * The place as a grid: where people can walk, how far every spot is from a wall,
 * and which way to walk from anywhere to get to a gate.
 */
export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** For every cell, metres left to walk and the direction to walk in. */
export interface Route {
  far: Float32Array;
  dx: Float32Array;
  dy: Float32Array;
}

const NEVER = 1e6;

export class Ground {
  readonly w: number;
  readonly h: number;
  readonly cell: number;
  readonly nx: number;
  readonly ny: number;
  /** 1 where nobody can stand. */
  readonly solid: Uint8Array;
  /** Walking speed compared with flat ground. Stairs are slower. */
  readonly pace: Float32Array;
  /** Metres to the nearest wall, and the direction away from it. */
  wall!: Route;
  /** How much of a circle of one metre around a cell is open ground. */
  free!: Float32Array;
  /** The left and right edges are joined, for a corridor without an end. */
  readonly endless: boolean;

  constructor(w: number, h: number, cell = 0.2, endless = false) {
    this.w = w;
    this.h = h;
    this.cell = cell;
    this.endless = endless;
    this.nx = Math.ceil(w / cell - 1e-6);
    this.ny = Math.ceil(h / cell - 1e-6);
    this.solid = new Uint8Array(this.nx * this.ny).fill(1);
    this.pace = new Float32Array(this.nx * this.ny).fill(1);
  }

  private each(r: Rect, change: (k: number) => void) {
    const { cell, nx, ny } = this;
    const i1 = Math.min(nx, Math.round(r.x1 / cell));
    const j1 = Math.min(ny, Math.round(r.y1 / cell));
    for (let j = Math.max(0, Math.round(r.y0 / cell)); j < j1; j++)
      for (let i = Math.max(0, Math.round(r.x0 / cell)); i < i1; i++) change(j * nx + i);
  }

  open(...rects: Rect[]) {
    for (const r of rects) this.each(r, (k) => (this.solid[k] = 0));
    return this;
  }

  close(...rects: Rect[]) {
    for (const r of rects) this.each(r, (k) => (this.solid[k] = 1));
    return this;
  }

  stairs(...rects: Rect[]) {
    for (const r of rects) this.each(r, (k) => (this.pace[k] = 0.5));
    return this;
  }

  /** Call once after the walls are in place. */
  ready() {
    const { nx, ny, cell, solid } = this;
    this.wall = this.route(null);
    const reach = Math.ceil(1 / cell);
    const circle: [number, number][] = [];
    for (let b = -reach; b <= reach; b++)
      for (let a = -reach; a <= reach; a++) if (Math.hypot(a, b) * cell <= 1) circle.push([a, b]);
    this.free = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        if (solid[j * nx + i]) continue;
        let open = 0;
        for (const [a, b] of circle) {
          const x = this.endless ? (i + a + nx) % nx : i + a;
          const y = j + b;
          if (x >= 0 && y >= 0 && x < nx && y < ny && !solid[y * nx + x]) open++;
        }
        this.free[j * nx + i] = open / circle.length;
      }
    return this;
  }

  /** Is this spot open ground, at least `gap` metres from any wall? */
  fits(x: number, y: number, gap = 0.2) {
    const i = Math.floor(x / this.cell);
    const j = Math.floor(y / this.cell);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.ny) return false;
    const k = j * this.nx + i;
    return !this.solid[k] && this.wall.far[k] >= gap;
  }

  /** The way to a target, or without one, the distance to the nearest wall. */
  route(target: Rect | null): Route {
    const { nx, ny, cell, solid, endless } = this;
    const size = nx * ny;
    const far = new Float32Array(size).fill(NEVER);
    const cost = new Float32Array(size).fill(cell);
    if (target) {
      this.each(target, (k) => {
        if (!solid[k]) far[k] = 0;
      });
      // People keep a little off the walls when they can.
      for (let k = 0; k < size; k++) cost[k] = cell * (1 + 1.2 * Math.exp(-Math.max(0, this.wall.far[k] - 0.2) / 0.25));
    } else for (let k = 0; k < size; k++) if (solid[k]) far[k] = 0;

    const at = (i: number, j: number) => {
      if (endless && !target) i = (i + nx) % nx;
      if (i < 0 || j < 0 || i >= nx || j >= ny) return target ? NEVER : 0;
      const k = j * nx + i;
      return target && solid[k] ? NEVER : far[k];
    };
    // Sweep over the grid from every corner until nothing gets shorter.
    for (let round = 0, change = 1; round < 80 && change > 1e-3; round++) {
      change = 0;
      for (let d = 0; d < 4; d++) {
        const right = !(d & 1);
        const down = !(d & 2);
        for (let jj = 0; jj < ny; jj++) {
          const j = down ? jj : ny - 1 - jj;
          for (let ii = 0; ii < nx; ii++) {
            const i = right ? ii : nx - 1 - ii;
            const k = j * nx + i;
            if (far[k] === 0 || (target && solid[k])) continue;
            const a = Math.min(at(i - 1, j), at(i + 1, j));
            const b = Math.min(at(i, j - 1), at(i, j + 1));
            const f = cost[k];
            const v = Math.abs(a - b) >= f ? Math.min(a, b) + f : (a + b + Math.sqrt(2 * f * f - (a - b) * (a - b))) / 2;
            if (v < far[k]) {
              change = Math.max(change, far[k] - v);
              far[k] = v;
            }
          }
        }
      }
    }

    const dx = new Float32Array(size);
    const dy = new Float32Array(size);
    const sign = target ? -1 : 1; // towards the target, or away from the wall
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (solid[k]) continue;
        const here = far[k];
        const side = (v: number) => (v >= NEVER ? here + cell : v);
        const gx = (side(at(i + 1, j)) - side(at(i - 1, j))) * sign;
        const gy = (side(at(i, j + 1)) - side(at(i, j - 1))) * sign;
        const m = Math.hypot(gx, gy);
        if (m > 1e-9) {
          dx[k] = gx / m;
          dy[k] = gy / m;
        }
      }
    return { far, dx, dy };
  }
}
