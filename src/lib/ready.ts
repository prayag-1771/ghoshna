"use client";

/** What has been worked out for a place: what to say when something happens, and how full it can be. Kept in this browser. */
import { useSyncExternalStore } from "react";
import { PARTS, type Instruction } from "../sim/instructions.ts";
import type { Room } from "../sim/room.ts";
import saved from "./ready.json" with { type: "json" };
import type { SavedPlace } from "./places.ts";

export interface Ready {
  /** Ids of its parts, joined with a plus. */
  id: string;
  /** People caught in a crush or left inside, saying nothing and saying this. */
  before: number;
  after: number;
  tried: number;
}

/** Ready lines are pressed as soon as something happens. */
export const READY_AT = 10;

export interface Sheet {
  lines: Record<string, Ready>;
  room?: Room;
}
const KEY = "ghoshna.sheets";

const ALL = Object.values(PARTS).flat();
export const instructionOf = (id: string): Instruction => ({ id, parts: id ? id.split("+").flatMap((p) => ALL.find((a) => a.id === p) ?? []) : [] });

/** Results belong to one set of measurements. New measurements need new results. */
const nameOf = (place: SavedPlace) => {
  const text = JSON.stringify([place.sizes, place.tongues]);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 33) ^ text.charCodeAt(i)) >>> 0;
  return `${place.id}.${hash.toString(36)}`;
};
export const slot = (situation: string, blocked: string[] = []) => [situation, ...[...blocked].sort()].join(" ");

const listeners = new Set<() => void>();
let cache: { raw: string | null; sheets: Record<string, Sheet> } = { raw: null, sheets: {} };

function read() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // No storage in this window. Results last as long as the page.
    return cache.sheets;
  }
  if (raw !== cache.raw) {
    try {
      cache = { raw, sheets: JSON.parse(raw ?? "{}") ?? {} };
    } catch {
      cache = { raw, sheets: {} };
    }
  }
  return cache.sheets;
}

const EMPTY: Sheet = { lines: {} };
const shipped = saved as Record<string, Sheet>;

export function useReady(place: SavedPlace): Sheet {
  const name = nameOf(place);
  const mine = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => read()[name] ?? EMPTY,
    () => EMPTY,
  );
  const example = place.example ? shipped[place.id] : EMPTY;
  return { lines: { ...example.lines, ...mine.lines }, room: mine.room ?? example.room };
}

export function keepReady(place: SavedPlace, { lines, room }: Partial<Sheet>) {
  const name = nameOf(place);
  const old = read()[name] ?? EMPTY;
  const sheets = { ...read(), [name]: { lines: { ...old.lines, ...lines }, room: room ?? old.room } };
  const raw = JSON.stringify(sheets);
  cache = { raw, sheets };
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    // Kept for as long as the page is open.
  }
  listeners.forEach((l) => l());
}
