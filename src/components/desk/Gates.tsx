"use client";

import { LoaderCircle, Mic, Square } from "lucide-react";
import { useState } from "react";
import { roughly } from "@/components/lines/CloseGate";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useMic } from "@/hooks/useMic";
import { report } from "@/lib/ask";
import { cn } from "@/lib/cn";
import type { GateState, useNight } from "@/lib/desk";
import { metres } from "@/lib/format";
import type { SavedPlace } from "@/lib/places";
import { useReady } from "@/lib/ready";
import type { Place } from "@/sim/place";
import { closeAt } from "@/sim/room";

const STATES: { value: GateState; label: string; on: string }[] = [
  { value: "open", label: "Open", on: "bg-after text-white" },
  { value: "filling", label: "Filling up", on: "bg-amber text-ink-950" },
  { value: "blocked", label: "Blocked", on: "bg-before text-white" },
];
const SAID: Record<string, GateState> = { clear: "open", filling: "filling", blocked: "blocked" };

/** Volunteers say what they see at the gates, and it changes what gets announced. `ahead` says how far that is. */
export function Gates({ saved, place, night, ahead }: { saved: SavedPlace; place: Place; night: ReturnType<typeof useNight>; ahead: string | null }) {
  const { room } = useReady(saved);
  const full = room && room.people[closeAt(room)];
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<{ text: string; ask?: { gate: string; state: GateState } } | null>(null);
  const nameOf = (id: string) => place.gates.find((g) => g.id === id)?.name ?? id;
  const wordOf = (state: GateState) => STATES.find((s) => s.value === state)!.label.toLowerCase();
  const set = (gate: string, state: GateState, how = "") => {
    if ((night.gates[gate] ?? "open") !== state) night.setGate(gate, state, `${nameOf(gate)}: ${wordOf(state)}${how}`);
  };

  const mic = useMic(async (audio) => {
    setBusy(true);
    setAnswer(null);
    try {
      const said = await report(audio, place.gates.map(({ id, name }) => ({ id, name })));
      const heard = said.heard ? `“${said.heard.text}”` : "";
      if (!said.gate || !said.state) setAnswer({ text: `${heard} doesn't say which way is meant, or how it looks there.` });
      else if (said.sure < 0.6) setAnswer({ text: `${heard} Is this right: ${nameOf(said.gate)} is ${wordOf(SAID[said.state])}?`, ask: { gate: said.gate, state: SAID[said.state] } });
      else {
        set(said.gate, SAID[said.state], ` (${heard})`);
        setAnswer({ text: `${heard} ${nameOf(said.gate)} is ${wordOf(SAID[said.state])}.` });
      }
    } catch (error) {
      setAnswer({ text: (error as Error).message });
    }
    setBusy(false);
  });

  return (
    <Card title="The ways in and out" note={full && `Stop letting people in at ${roughly(full)}, in the hall and the lane together.`}>
      <ul className="space-y-4">
        {place.gates.map((gate) => {
          const state = night.gates[gate.id] ?? "open";
          return (
            <li key={gate.id}>
              <fieldset>
                <legend className="mb-1.5">
                  <span className="font-medium">{gate.name}</span> <span className="text-text-dim">{metres(gate.width)}</span>
                </legend>
                <div className="grid grid-cols-3 gap-1 rounded-lg bg-paper p-1">
                  {STATES.map((s) => (
                    <label
                      key={s.value}
                      className={cn(
                        "flex h-11 cursor-pointer items-center justify-center rounded-md px-1 text-center leading-tight transition-colors has-focus-visible:outline-2 has-focus-visible:outline-before-lit",
                        state === s.value ? cn("font-medium", s.on) : "text-text-dim hover:text-text",
                      )}
                    >
                      <input type="radio" className="sr-only" name={gate.id} checked={state === s.value} onChange={() => set(gate.id, s.value)} /> {s.label}
                    </label>
                  ))}
                </div>
              </fieldset>
            </li>
          );
        })}
      </ul>
      {ahead && (
        <p role="status" className="mt-3 flex gap-2.5 text-[15px] leading-snug">
          <LoaderCircle className="size-5 shrink-0 animate-spin" /> This changes what works, so the announcements are being worked out again. {ahead}
        </p>
      )}
      <Button look="outline" className="mt-5 w-full" disabled={busy || mic.state === "asking"} onClick={mic.toggle}>
        {busy ? <LoaderCircle className="size-5 animate-spin" /> : mic.state === "on" ? <Square className="size-4 text-before" fill="currentColor" /> : <Mic className="size-5" />}
        {busy ? "Listening…" : mic.state === "on" ? "Done" : "Say what you see"}
      </Button>
      <div role="status" className="mt-3 text-[15px] text-text-dim">
        {answer?.text ?? mic.problem ?? "In any Indian language, for example “the way in is jammed”."}
        {answer?.ask && (
          <span className="mt-2 flex gap-2">
            <Button size="sm" onClick={() => { set(answer.ask!.gate, answer.ask!.state); setAnswer(null); }}>Yes</Button>
            <Button size="sm" look="outline" onClick={() => setAnswer(null)}>No</Button>
          </span>
        )}
      </div>
    </Card>
  );
}
