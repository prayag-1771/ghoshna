/**
 * Draws the search while it runs. Nothing here is made up: every square replays
 * a run that has just been simulated, and its number is the people crushed in it.
 */
import type { Tried } from "@/sim/check";
import type { Place } from "@/sim/place";
import { FINE } from "@/sim/room";
import type { Recording } from "@/sim/run";

export interface Tile {
  text: string;
  tried?: Tried;
  /** Seconds since the wall opened. */
  from?: number;
  /** One of the best few, which get a second and stricter test. */
  short?: boolean;
}

const CELL = 0.36; // metres for every dot of a small picture
const LOOP = 4.2; // seconds to replay a run
const [GREEN, AMBER, RED] = ["#5fd0b5", "#f0a13a", "#ff6a45"];

export const toneOf = (crushed: number) => (crushed <= FINE ? GREEN : crushed < 60 ? AMBER : RED);

/** The ground as a small picture, turned the same way round as the 3D stage. */
class Thumb {
  readonly w: number;
  readonly h: number;
  private readonly ground: Uint8ClampedArray;
  private readonly picture: ImageData;
  readonly canvas: HTMLCanvasElement;
  private readonly g: CanvasRenderingContext2D;

  constructor(place: Place) {
    this.w = Math.ceil(place.w / CELL);
    this.h = Math.ceil(place.h / CELL);
    this.canvas = document.createElement("canvas");
    this.canvas.width = this.w;
    this.canvas.height = this.h;
    this.g = this.canvas.getContext("2d")!;
    this.picture = this.g.createImageData(this.w, this.h);
    for (const [k, r] of place.open.entries())
      for (let y = Math.floor(r.y0 / CELL); y < r.y1 / CELL; y++)
        for (let x = Math.floor(r.x0 / CELL); x < r.x1 / CELL; x++) this.dot(x, y, k === 2 ? 74 : 56, k === 2 ? 40 : 51, k === 2 ? 30 : 42, 1);
    this.ground = this.picture.data.slice();
  }

  private dot(x: number, y: number, r: number, g: number, b: number, size = 2) {
    const { w, h } = this;
    for (let a = 0; a < size; a++)
      for (let c = 0; c < size; c++) {
        const px = w - 1 - x - a;
        const py = h - 1 - y - c;
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const at = (py * w + px) * 4;
        this.picture.data[at] = r;
        this.picture.data[at + 1] = g;
        this.picture.data[at + 2] = b;
        this.picture.data[at + 3] = 255;
      }
  }

  /** Everybody at one moment, with the tight ones last so that they stay visible. */
  draw(r: Recording | null, seconds = 0) {
    this.picture.data.set(this.ground);
    if (!r) {
      this.g.putImageData(this.picture, 0, 0);
      return this.canvas;
    }
    const at = Math.min(r.frames - 1.001, Math.max(0, seconds / r.every));
    const f = Math.floor(at);
    const u = at - f;
    for (const hot of [false, true])
      for (let i = 0; i < r.people; i++) {
        const a = f * r.people + i;
        const b = a + r.people;
        if (r.xy[a * 2] === 65535 || r.xy[b * 2] === 65535) continue;
        const tight = r.tight[a] / 16;
        if (tight >= 6.8 !== hot) continue;
        const x = (r.xy[a * 2] + (r.xy[b * 2] - r.xy[a * 2]) * u) / 100;
        const y = (r.xy[a * 2 + 1] + (r.xy[b * 2 + 1] - r.xy[a * 2 + 1]) * u) / 100;
        const [red, green, blue] = hot ? [255, 74, 40] : r.mood[a] === 2 ? [96, 168, 230] : tight > 5 ? [240, 175, 95] : [205, 196, 178];
        this.dot((x / CELL) | 0, (y / CELL) | 0, red, green, blue);
      }
    this.g.putImageData(this.picture, 0, 0);
    return this.canvas;
  }
}

export interface WallOptions {
  canvas: HTMLCanvasElement;
  /** Empty boxes in the page that say where to draw. */
  stage: HTMLElement;
  plot: HTMLElement;
  place: Place;
  tiles: Tile[];
  /** What happens if nobody says anything. */
  silence: { recording?: Recording; crushed: number };
  still: boolean;
  onFrame: (now: { tried: number; safe: number; text: string }) => void;
}

const ease = (u: number) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;

export class Wall {
  private readonly o: WallOptions;
  private readonly g: CanvasRenderingContext2D;
  private readonly thumb: Thumb;
  private readonly empty: CanvasImageSource;
  private readonly watcher: ResizeObserver;
  private request = 0;
  private start = 0;
  private now = 0;
  private size = { w: 0, h: 0 };
  private over: number | null = null;
  private spoken = { text: "", at: -9 };

  constructor(options: WallOptions) {
    this.o = options;
    this.g = options.canvas.getContext("2d")!;
    this.thumb = new Thumb(options.place);
    this.empty = new Thumb(options.place).draw(null);
    this.watcher = new ResizeObserver(() => this.resize());
    this.watcher.observe(options.canvas);
    this.resize();
    options.stage.addEventListener("pointermove", this.point);
    options.stage.addEventListener("pointerleave", this.leave);
    const tick = (ms: number) => {
      this.request = requestAnimationFrame(tick);
      this.start ||= ms;
      const now = (ms - this.start) / 1000;
      // Twenty pictures a second are plenty for small squares, and leave a quarter more of the processor to the runs.
      if (now > 1 && now - this.now < 0.045) return;
      this.now = now;
      this.draw();
    };
    this.request = requestAnimationFrame(tick);
  }

  dispose() {
    cancelAnimationFrame(this.request);
    this.watcher.disconnect();
    this.o.stage.removeEventListener("pointermove", this.point);
    this.o.stage.removeEventListener("pointerleave", this.leave);
  }

  private point = (e: PointerEvent) => {
    const grid = this.grid();
    const k = Math.floor((e.clientX - grid.left) / grid.w) + Math.floor((e.clientY - grid.top) / grid.h) * grid.cols;
    this.over = k >= 0 && k < this.o.tiles.length ? k : null;
  };
  private leave = () => {
    this.over = null;
  };

  private resize() {
    const { canvas } = this.o;
    const sharp = Math.min(2, window.devicePixelRatio || 1);
    this.size = { w: canvas.clientWidth, h: canvas.clientHeight };
    canvas.width = this.size.w * sharp;
    canvas.height = this.size.h * sharp;
    this.g.setTransform(sharp, 0, 0, sharp, 0, 0);
  }

  /** The number of columns that makes the pictures largest. */
  private grid() {
    const { left, top, width, height } = this.o.stage.getBoundingClientRect();
    const n = this.o.tiles.length;
    let best = { cols: 1, scale: 0 };
    for (let cols = 2; cols <= 16; cols++) {
      const rows = Math.ceil(n / cols);
      const scale = Math.min((width / cols - 12) / this.thumb.w, (height / rows - 30) / this.thumb.h);
      if (scale > best.scale) best = { cols, scale };
    }
    const rows = Math.ceil(n / best.cols);
    return { left, top, cols: best.cols, w: width / best.cols, h: Math.min(height / rows, this.thumb.h * best.scale + 46), scale: best.scale };
  }

  private draw() {
    const { g, now, o, thumb } = this;
    g.clearRect(0, 0, this.size.w, this.size.h);
    const grid = this.grid();
    const checking = o.tiles.some((t) => t.short);
    let tried = 0;
    let safe = 0;
    g.imageSmoothingEnabled = true;
    g.textAlign = "left";
    const empty = this.empty;
    o.tiles.forEach((tile, k) => {
      const x = grid.left + (k % grid.cols) * grid.w + 6;
      const y = grid.top + Math.floor(k / grid.cols) * grid.h;
      const w = grid.w - 12;
      const h = grid.h - 10;
      const opens = ease((now - 0.1 - (k % grid.cols) * 0.03 - Math.floor(k / grid.cols) * 0.05) / 0.4);
      if (opens <= 0) return;
      const { tried: result } = tile;
      if (result) tile.from ??= now;
      const age = result ? now - tile.from! : 0;
      const crushed = result ? result.outcome.crushed + result.outcome.inside : 0;
      if (result) {
        tried++;
        if (crushed <= FINE) safe++;
        if (tile.from! > this.spoken.at) this.spoken = { text: tile.text, at: tile.from! };
      }
      const faded = checking && !tile.short ? 0.28 : 1;
      g.globalAlpha = opens * faded;
      g.fillStyle = "#1c1a14";
      g.beginPath();
      g.roundRect(x, y, w, h, 7);
      g.fill();
      const recording = result?.outcome.recording;
      const wide = thumb.w * grid.scale;
      const high = thumb.h * grid.scale;
      if (recording) {
        const seconds = recording.every * (recording.frames - 1);
        // Straight to the end for people who ask for less motion.
        const at = o.still ? seconds : Math.min(1, (age % (LOOP + 1.2)) / LOOP) * seconds;
        g.drawImage(thumb.draw(recording, at), x + (w - wide) / 2, y + 3, wide, high);
        const shown = Math.round(crushed * ease(age / 1.1));
        g.fillStyle = toneOf(shown);
        g.font = `600 ${Math.min(24, Math.max(15, h * 0.2))}px "Anek Latin Variable", system-ui, sans-serif`;
        g.fillText(String(shown), x + 8, y + h - 7);
      } else {
        // Still waiting for its turn: the empty ground, breathing a little.
        g.globalAlpha = opens * (o.still ? 0.6 : 0.55 + 0.2 * Math.sin(now * 2.4 - k * 0.5));
        g.drawImage(empty, x + (w - wide) / 2, y + 3, wide, high);
      }
      if (result && (crushed <= FINE || tile.short || this.over === k)) {
        g.strokeStyle = this.over === k ? "#f2f0eb" : tile.short && crushed > FINE ? AMBER : GREEN;
        g.globalAlpha = opens * (tile.short ? 1 : 0.75 * faded);
        g.lineWidth = tile.short || this.over === k ? 2 : 1.25;
        g.beginPath();
        g.roundRect(x, y, w, h, 7);
        g.stroke();
      }
      g.globalAlpha = 1;
    });
    this.plot();
    o.onFrame({ tried, safe, text: this.over !== null ? o.tiles[this.over].text : this.spoken.text });
  }

  /** Every announcement as a dot, in the order they were tried. Lower is safer. */
  private plot() {
    const { g, o } = this;
    const { left, top, width, height } = o.plot.getBoundingClientRect();
    if (width < 60) return;
    const most = Math.max(o.silence.crushed * 1.2, 40, ...o.tiles.map((t) => (t.tried ? t.tried.outcome.crushed + t.tried.outcome.inside : 0)));
    const y = (n: number) => top + 6 + (height - 14) * (1 - Math.sqrt(n / most));
    g.strokeStyle = "#837c6c";
    g.lineWidth = 1;
    g.setLineDash([4, 4]);
    g.beginPath();
    g.moveTo(left, y(o.silence.crushed));
    g.lineTo(left + width, y(o.silence.crushed));
    g.stroke();
    g.setLineDash([]);
    g.strokeStyle = "#443f34";
    g.beginPath();
    g.moveTo(left, y(0) + 5);
    g.lineTo(left + width, y(0) + 5);
    g.stroke();
    const order = o.tiles.filter((t) => t.from !== undefined).sort((a, b) => a.from! - b.from!);
    order.forEach((t, k) => {
      const n = t.tried!.outcome.crushed + t.tried!.outcome.inside;
      const fresh = Math.max(0, 1 - (this.now - t.from!) / 0.8);
      g.fillStyle = toneOf(n);
      g.beginPath();
      g.arc(left + 6 + ((width - 12) * k) / Math.max(1, o.tiles.length - 1), y(n), 3.2 + 3 * fresh, 0, Math.PI * 2);
      g.fill();
    });
  }
}
