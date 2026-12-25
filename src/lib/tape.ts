/**
 * Runs worked out beforehand, made small enough to send: the front page plays them at once on any phone.
 * One picture a second, people to the nearest 5 cm.
 */
import type { Recording } from "../sim/run.ts";

const NOBODY = 65535;
const AWAY = -128;
const GRID = 5; // centimetres

/** Small numbers in long rows, which is what compression is good at. */
export function pack({ frames, people, xy, tight, mood }: Recording) {
  const out = new DataView(new ArrayBuffer(4 + people * 4 + people * frames * 3));
  out.setUint16(0, frames);
  out.setUint16(2, people);
  const moves = 4 + people * 4;
  const n = people * frames;
  for (let i = 0; i < people; i++) {
    let [x, y] = [-1, -1];
    for (let f = 0; f < frames; f++) {
      const from = f * people + i;
      const to = moves + i * frames + f;
      if (xy[from * 2] === NOBODY) {
        out.setInt8(to, AWAY);
        continue;
      }
      const [nx, ny] = [Math.round(xy[from * 2] / GRID), Math.round(xy[from * 2 + 1] / GRID)];
      if (x < 0) {
        out.setUint16(4 + i * 4, nx);
        out.setUint16(6 + i * 4, ny);
        [x, y] = [nx, ny];
      }
      if (Math.max(Math.abs(nx - x), Math.abs(ny - y)) > 127) throw new Error(`Person ${i} moves too far in one second`);
      out.setInt8(to, nx - x);
      out.setInt8(to + n, ny - y);
      out.setUint8(to + n * 2, (tight[from] >> 2 << 2) | mood[from]);
      [x, y] = [nx, ny];
    }
  }
  return new Uint8Array(out.buffer);
}

export function unpack(bytes: ArrayBuffer): Recording {
  const from = new DataView(bytes);
  const [frames, people] = [from.getUint16(0), from.getUint16(2)];
  const moves = 4 + people * 4;
  const n = people * frames;
  const xy = new Uint16Array(n * 2).fill(NOBODY);
  const [tight, mood] = [new Uint8Array(n), new Uint8Array(n)];
  for (let i = 0; i < people; i++) {
    let [x, y] = [from.getUint16(4 + i * 4), from.getUint16(6 + i * 4)];
    for (let f = 0; f < frames; f++) {
      const at = moves + i * frames + f;
      if (from.getInt8(at) === AWAY) continue;
      x += from.getInt8(at);
      y += from.getInt8(at + n);
      const to = f * people + i;
      xy[to * 2] = x * GRID;
      xy[to * 2 + 1] = y * GRID;
      const both = from.getUint8(at + n * 2);
      tight[to] = both & 252;
      mood[to] = both & 3;
    }
  }
  return { every: 1, frames, people, xy, tight, mood };
}

/** Fetches one of them. The file is already compressed. */
export async function fetchTape(name: string, signal?: AbortSignal) {
  const answer = await fetch(`/shown/${name}.bin`, { signal });
  if (!answer.ok || !answer.body) throw new Error("This recording could not be loaded.");
  return unpack(await new Response(answer.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
}
