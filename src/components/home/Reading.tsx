"use client";

import { EXAMPLES, useGround } from "@/lib/places";
import { percent } from "@/lib/format";
import shown from "@/lib/shown.json";

const { said } = shown;
const groups = said.groups as Record<string, Record<string, number>>;

/** One sentence, and what each part of the crowd takes from it. */
export function Reading() {
  const place = useGround(EXAMPLES[0]);
  return (
    <div>
      <blockquote lang="bn" className="text-3xl leading-snug font-medium text-balance sm:text-[2.6rem] sm:leading-snug">{said.text}</blockquote>
      <p className="mt-2 text-lg text-text-dim">{said.meaning}</p>
      <ul className="mt-9 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
        {place.areas.map((area) => {
          const shares = [...area.options.map((o) => ({ id: o.id, text: o.text, p: groups[area.id][o.id] })), { id: "same", text: "Carry on as before", p: groups[area.id].same }].sort((a, b) => b.p - a.p);
          const [first, ...rest] = shares;
          return (
            <li key={area.id}>
              <h3 className="text-text-dim">{area.name}</h3>
              <p className="mt-1 text-5xl leading-none font-semibold tabular-nums">{percent(first.p)}</p>
              <p className="mt-2 text-lg leading-snug lg:min-h-[3.3em]">{first.text}</p>
              <div aria-hidden className="mt-3 flex h-3 gap-0.5 overflow-hidden rounded-full">
                {shares.map((s, k) => (
                  <span key={s.id} style={{ flexGrow: s.p, background: k ? ["#8fb9dc", "#b4cfe4", "#cfdfeb", "#dfe7ec"][k - 1] : "#2f7fc4" }} />
                ))}
              </div>
              <ul className="mt-3 space-y-1 text-[15px] text-text-dim">
                {rest.filter((s) => s.p >= 0.05).map((s) => (
                  <li key={s.id} className="grid grid-cols-[2.4rem_1fr]"><span className="tabular-nums">{percent(s.p)}</span> {s.text}</li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
