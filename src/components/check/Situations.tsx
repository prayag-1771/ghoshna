"use client";

import { CloudRain, Flame, Megaphone, UsersRound, ZapOff, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { SITUATIONS } from "@/sim/situation";

export const ICONS: Record<string, LucideIcon> = { rain: CloudRain, rumour: Megaphone, dark: ZapOff, fire: Flame, full: UsersRound };
/** The most common reasons for a crush at a festival come first. */
export const ORDER = ["rain", "rumour", "dark", "fire", "full"];

export function Situations({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">What has happened?</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {ORDER.map((id) => {
          const Icon = ICONS[id];
          const on = id === value;
          return (
            <label
              key={id}
              className={cn(
                "flex h-12 cursor-pointer items-center gap-2.5 rounded-lg border px-3 leading-tight transition-colors",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-before-lit",
                on ? "border-bone bg-bone font-medium text-ink-950" : "border-ink-600 bg-ink-950/50 text-bone hover:border-bone-dim",
              )}
            >
              <input type="radio" name="situation" className="sr-only" checked={on} onChange={() => onChange(id)} />
              <Icon className="size-5 shrink-0" aria-hidden /> {SITUATIONS[id].name}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
