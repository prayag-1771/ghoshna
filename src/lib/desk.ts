"use client";

/** What happened tonight, kept in this browser so that a closed page loses nothing. */
import { useCallback, useSyncExternalStore } from "react";

export interface Entry {
  /** Milliseconds since 1970. */
  at: number;
  text: string;
}
export type GateState = "open" | "filling" | "blocked";
interface Night {
  gates: Record<string, GateState>;
  log: Entry[];
}

const KEY = (id: string) => `ghoshna.night.${id}`;
const START: Night = { gates: {}, log: [] };
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; night: Night }>();

function read(id: string): Night {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY(id));
  } catch {
    return cache.get(id)?.night ?? START;
  }
  const before = cache.get(id);
  if (before && before.raw === raw) return before.night;
  let night = START;
  try {
    const saved = JSON.parse(raw ?? "null");
    if (saved && Array.isArray(saved.log) && saved.gates) night = saved;
  } catch {
    // Unreadable. Start a new one.
  }
  cache.set(id, { raw, night });
  return night;
}

function write(id: string, night: Night) {
  const raw = JSON.stringify(night);
  cache.set(id, { raw, night });
  try {
    localStorage.setItem(KEY(id), raw);
  } catch {
    // Kept for as long as the page is open.
  }
  listeners.forEach((l) => l());
}

export function useNight(id: string) {
  const night = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => read(id),
    () => START,
  );
  const note = useCallback((text: string) => {
    const now = read(id);
    write(id, { ...now, log: [{ at: Date.now(), text }, ...now.log].slice(0, 200) });
  }, [id]);
  const setGate = useCallback((gate: string, state: GateState, text: string) => {
    const now = read(id);
    write(id, { gates: { ...now.gates, [gate]: state }, log: [{ at: Date.now(), text }, ...now.log].slice(0, 200) });
  }, [id]);
  const clear = useCallback(() => write(id, START), [id]);
  return { ...night, note, setGate, clear };
}

export const timeOf = (at: number) => new Date(at).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
