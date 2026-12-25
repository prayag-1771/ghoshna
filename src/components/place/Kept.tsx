"use client";

import { CircleCheck, CloudOff, LoaderCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { canKeep, isKept, keep } from "@/lib/keep";
import type { SavedPlace } from "@/lib/places";

type State = "looking" | "saving" | "kept" | "failed" | "impossible";

/** Saves the place on this device and says so, because on the day the network can be gone. */
export function Kept({ place, advice, className }: { place: SavedPlace; advice?: boolean; className?: string }) {
  const [state, setState] = useState<State>("looking");

  const save = useCallback(async (quietly = false) => {
    if (!quietly) setState("saving");
    try {
      await keep(place);
      setState("kept");
    } catch {
      // What was kept before is still there, only older.
      if (!quietly) setState("failed");
    }
  }, [place]);

  useEffect(() => {
    // The pages of the development server change all the time, so they are not kept.
    if (process.env.NODE_ENV !== "production") return;
    let here = true;
    void (async () => {
      if (!canKeep()) return setState("impossible");
      const { kept, current } = await isKept(place).catch(() => ({ kept: false, current: false }));
      if (!here) return;
      if (kept) setState("kept");
      if (!kept || !current) await save(kept);
    })();
    return () => {
      here = false;
    };
  }, [place, save]);

  const Icon = state === "kept" ? CircleCheck : state === "saving" ? LoaderCircle : CloudOff;
  return (
    <p role="status" className={cn("flex min-h-6 items-start gap-2.5 text-text-dim", className)}>
      {state !== "looking" && <Icon className={cn("mt-0.5 size-5 shrink-0", state === "kept" && "text-after", state === "saving" && "animate-spin")} aria-hidden />}
      {state === "saving" && "Saving it on this device, so that it works without the internet."}
      {state === "kept" && (
        <span>
          Saved on this device: it opens and plays without the internet.
          {advice && " Phones may clear away what has not been opened for a week, so open it once on the day before."}
        </span>
      )}
      {state === "failed" && (
        <span>
          Not saved on this device yet, so it needs the internet.{" "}
          <button type="button" onClick={() => save()} className="font-medium text-text underline underline-offset-4">Try again</button>
        </span>
      )}
      {state === "impossible" && "This browser can't save the page, so it needs the internet on the day. Print the sheet too."}
    </p>
  );
}
