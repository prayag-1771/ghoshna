"use client";

/** The places people have added. They stay in this browser and are sent nowhere. */
import { useMemo, useSyncExternalStore } from "react";
import { fits, PANDAL, pandal, SIZES, type PandalSizes } from "../sim/place.ts";
import { LANGUAGES } from "./languages.ts";

export interface Tongue {
  code: string;
  /** Share of the crowd that understands it. */
  share: number;
}

export interface SavedPlace {
  id: string;
  name: string;
  sizes: PandalSizes;
  /** In the order they are spoken. */
  tongues: Tongue[];
  example?: boolean;
}

export const EXAMPLES: SavedPlace[] = [
  {
    id: "kolkata",
    name: "Puja pandal in a lane",
    sizes: PANDAL,
    tongues: [{ code: "bn-IN", share: 0.9 }, { code: "hi-IN", share: 0.6 }, { code: "en-IN", share: 0.3 }],
    example: true,
  },
  {
    id: "pune",
    name: "Ganpati hall behind a market street",
    sizes: { lane: 5, gate: 2.4, passage: 7, hallWidth: 16, hallDepth: 12, exit: 1.8, inside: 260, waiting: 520, perMinute: 70 },
    tongues: [{ code: "mr-IN", share: 0.85 }, { code: "hi-IN", share: 0.75 }],
    example: true,
  },
];

const KEY = "ghoshna.places";
const listeners = new Set<() => void>();
let cache: { raw: string | null; places: SavedPlace[] } = { raw: null, places: [] };

const good = (p: Partial<SavedPlace> | null): p is SavedPlace =>
  !!p && typeof p.id === "string" && typeof p.name === "string" && !!p.sizes && Array.isArray(p.tongues) &&
  Object.keys(PANDAL).every((k) => Number.isFinite((p.sizes as unknown as Record<string, number>)[k]));

function mine(): SavedPlace[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Private windows can refuse storage. The examples still work.
  }
  if (raw !== cache.raw) {
    let places: SavedPlace[] = [];
    try {
      const list = JSON.parse(raw ?? "[]");
      places = Array.isArray(list) ? list.filter(good) : [];
    } catch {
      // Something else wrote here. Start again.
    }
    cache = { raw, places };
  }
  return cache.places;
}

function write(places: SavedPlace[]) {
  localStorage.setItem(KEY, JSON.stringify(places));
  listeners.forEach((l) => l());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};
const NONE: SavedPlace[] = [];

/** Everything saved here, newest first. Null while the page is still loading. */
export function useMyPlaces(): SavedPlace[] | null {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const places = useSyncExternalStore(subscribe, mine, () => NONE);
  return ready ? places : null;
}

export function usePlace(id: string): SavedPlace | null | undefined {
  const saved = useMyPlaces();
  return EXAMPLES.find((p) => p.id === id) ?? (saved === null ? undefined : (saved.find((p) => p.id === id) ?? null));
}

export function savePlace(place: Omit<SavedPlace, "id" | "example"> & { id?: string }): SavedPlace {
  const saved: SavedPlace = { ...place, id: place.id ?? Math.random().toString(36).slice(2, 9) };
  write([saved, ...mine().filter((p) => p.id !== saved.id)]);
  return saved;
}

export const deletePlace = (id: string) => write(mine().filter((p) => p.id !== id));

/** The place as the simulation needs it. */
export const useGround = (saved: SavedPlace) => useMemo(() => pandal(saved.sizes, saved.name), [saved]);

/** People for every square metre, where they stand before anything happens. */
export function density({ sizes: s }: Pick<SavedPlace, "sizes">) {
  const line = 34.5 * s.lane;
  return { hall: s.inside / (s.hallWidth * s.hallDepth), lane: s.waiting / line };
}

/** A place as a link, to open it on another phone. What comes after the # stays in the browser: no server gets to see it. */
export function linkTo({ id, name, sizes, tongues, example }: SavedPlace) {
  if (example) return `/places/${id}/lines`;
  const all = [["id", id], ["name", name], ...SIZES.map((k) => [k, String(sizes[k])]), ...tongues.map((t) => [t.code, String(t.share)])];
  return `/places/open#${new URLSearchParams(all)}`;
}

/** Null if a part is missing or makes no sense, because anybody can write a link. */
export function fromLink(hash: string): SavedPlace | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const [id, name] = [q.get("id") ?? "", (q.get("name") ?? "").trim()];
  const sizes = Object.fromEntries(SIZES.map((k) => [k, Number(q.get(k) ?? NaN)])) as unknown as PandalSizes;
  // In the order of the link, because the first language is spoken first.
  const tongues = [...q].filter(([k]) => LANGUAGES.some((l) => l.code === k)).map(([code, share]) => ({ code, share: Number(share) }));
  const good =
    /^[a-z0-9]{3,12}$/.test(id) && !EXAMPLES.some((e) => e.id === id) && name && name.length <= 80 && SIZES.every((k) => fits(k, sizes[k])) &&
    tongues.length > 0 && tongues.length <= 4 && tongues.every((t) => t.share > 0 && t.share <= 1);
  return good ? { id, name, sizes, tongues } : null;
}
