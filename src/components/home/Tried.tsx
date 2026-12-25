"use client";

import { useState } from "react";
import { useWidth } from "@/hooks/useWidth";
import { number } from "@/lib/format";
import { instructionOf } from "@/lib/ready";
import shown from "@/lib/shown.json";
import { meaning } from "@/lib/words";

const ALL = (shown.tried as [string, number][]).map(([id, caught]) => ({ id, caught, text: id === "nothing" ? "Say nothing" : meaning(instructionOf(id)) }));
const SILENCE = ALL.find((t) => t.id === "nothing")!;
const SAFE = 3;
/** Sounds like the right thing to say, and does harm. It is the one to start with. */
const FIRST = ALL.findIndex((t) => t.id === "hall.out");
const WORSE = ALL.filter((t) => t.caught > SILENCE.caught).length;
const SAFE_ONES = ALL.filter((t) => t.caught <= SAFE).length;
const TRIED = ALL.length;

const colour = (t: (typeof ALL)[number]) => (t === SILENCE ? "#8a8272" : t.caught <= SAFE ? "var(--color-after)" : t.caught > SILENCE.caught ? "var(--color-before)" : "#c3bba9");

/** Every announcement the search tried on the pandal in the rain, from the best to the worst. */
export function Tried() {
  const [box, width] = useWidth<HTMLDivElement>(1100);
  const [at, setAt] = useState(FIRST);
  const height = 300;
  const pad = { top: 30, bottom: 34, left: 0, right: 0 };
  const top = 320;
  const step = (width - pad.left - pad.right) / ALL.length;
  const bar = Math.min(18, step - 2);
  const x = (k: number) => pad.left + step * (k + 0.5);
  const y = (n: number) => height - pad.bottom - (n / top) * (height - pad.top - pad.bottom);
  const base = y(0);
  const chosen = ALL[at];
  const quiet = ALL.indexOf(SILENCE);

  return (
    <figure>
      <p className="flex min-h-22 items-start gap-4 sm:min-h-14 sm:items-center">
        <b className="w-[2.1em] shrink-0 text-4xl leading-none font-semibold tabular-nums">{number(chosen.caught)}</b>
        <span className="text-lg leading-snug">{chosen.text}</span>
      </p>
      <div ref={box} className="[contain:inline-size]">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${TRIED} announcements, from the best to the worst. ${SAFE_ONES} leave three people or fewer caught in a crush, and ${WORSE} are worse than saying nothing.`}
          className="block touch-pan-y"
          onPointerMove={(e) => setAt(Math.min(ALL.length - 1, Math.max(0, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - pad.left) / step))))}
          onPointerDown={(e) => setAt(Math.min(ALL.length - 1, Math.max(0, Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left - pad.left) / step))))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setAt(FIRST)}
        >
          <rect x={x(at) - step / 2} y={0} width={step} height={base} fill="#dfdacc" />
          <line x1={0} x2={width} y1={y(SILENCE.caught)} y2={y(SILENCE.caught)} stroke="#8a8272" strokeDasharray="3 4" />
          {ALL.map((t, k) => {
            const tall = Math.max(5, base - y(t.caught));
            const r = Math.min(4, bar / 2);
            return (
              <path
                key={t.id}
                d={`M${x(k) - bar / 2} ${base}v${-(tall - r)}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}v${tall - r}z`}
                fill={colour(t)}
              />
            );
          })}
          <line x1={0} x2={width} y1={base} y2={base} stroke="#bdb7a8" />
          <g fontSize="15" fill="var(--color-text)">
            <text x={0} y={base + 23}>Safest</text>
            <text x={width} y={base + 23} textAnchor="end">Most dangerous</text>
            <text x={x(quiet)} y={base + 23} textAnchor="middle" fill="var(--color-text-dim)">Say nothing</text>
            <text x={0} y={y(SILENCE.caught) - 8} fill="var(--color-text-dim)">{number(SILENCE.caught)} if nobody speaks</text>
            <text x={width - step / 2 + bar / 2} y={y(ALL.at(-1)!.caught) - 8} textAnchor="end" fontWeight="600">{number(ALL.at(-1)!.caught)}</text>
          </g>
        </svg>
      </div>
      <details className="mt-3 text-text-dim">
        <summary className="w-fit underline-offset-4 hover:underline">Show all {TRIED} as a list</summary>
        <ol className="mt-3 divide-y divide-rule text-text">
          {ALL.map((t) => (
            <li key={t.id} className="flex gap-4 py-1.5">
              <b className="w-10 shrink-0 text-right font-semibold tabular-nums">{number(t.caught)}</b> {t.text}
            </li>
          ))}
        </ol>
      </details>
    </figure>
  );
}
