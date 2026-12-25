import { cn } from "@/lib/cn";
import { percent } from "@/lib/format";
import type { Place } from "@/sim/place";
import type { Speech } from "@/sim/run";

const AS_BEFORE = "Carry on as before";

/** What each part of the crowd makes of the words. */
export function Shares({ place, speech }: { place: Place; speech: Speech }) {
  return (
    <ul className="divide-y divide-rule">
      {place.areas.map((area) => {
        const shares = speech.groups[area.id] ?? { same: 1 };
        const rows = [...area.options.map((o) => ({ id: o.id, text: o.text, p: shares[o.id] ?? 0 })), { id: "same", text: AS_BEFORE, p: shares.same ?? 0 }]
          .filter((r) => r.p >= 0.05)
          .sort((a, b) => b.p - a.p);
        return (
          <li key={area.id} className="grid gap-x-6 gap-y-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[11rem_1fr]">
            <p className="font-medium">{area.name}</p>
            <ul className="space-y-1.5">
              {rows.map((r) => (
                <li key={r.id} className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[3rem_9rem_minmax(0,1fr)]">
                  <span className="text-right font-semibold tabular-nums">{percent(r.p)}</span>
                  <span aria-hidden className="h-2.5 rounded-full bg-paper max-sm:order-3 max-sm:col-start-2">
                    <span className={cn("block h-full rounded-full", r.id === "same" ? "bg-[#b9b2a2]" : "bg-[#2f7fc4]")} style={{ width: `${Math.max(3, r.p * 100)}%` }} />
                  </span>
                  <span className={r.id === "same" ? "text-text-dim" : ""}>{r.text}</span>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
