"use client";

import { useState, type PointerEvent } from "react";
import { useWidth } from "@/hooks/useWidth";
import { clock, number } from "@/lib/format";
import { LASTS } from "@/sim/run";

export interface Line {
  key: string;
  /** People crushed so far, for every second. */
  curve: number[];
  color: string;
}

const INK = { text: "var(--color-text)", dim: "var(--color-text-dim)", grid: "#e6e2d7", axis: "#bdb7a8", surface: "var(--color-card)" };

/** How many people have been crushed, second by second, for each thing that was said. */
export function CurveChart({ lines, at, time, height = 300 }: { lines: Line[]; at: number; time?: number; height?: number }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const narrow = width < 480;
  const pad = { top: 26, right: narrow ? 96 : 132, bottom: 32, left: 44 };
  const most = Math.max(20, ...lines.map((l) => l.curve.at(-1) ?? 0));
  const step = [5, 10, 20, 50, 100, 200, 250, 500].find((s) => most / s <= 5) ?? 500;
  const top = Math.ceil(most / step) * step;
  const x = (s: number) => pad.left + (s / LASTS) * (width - pad.left - pad.right);
  const y = (n: number) => height - pad.bottom - (n / top) * (height - pad.top - pad.bottom);
  const valueAt = (l: Line, s: number) => l.curve[Math.min(l.curve.length - 1, Math.round(s))] ?? 0;

  // End labels keep out of each other's way.
  const ends = lines.map((l) => ({ l, y: y(l.curve.at(-1) ?? 0) })).sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) ends[k].y = Math.max(ends[k].y, ends[k - 1].y + 36);
  const over = (ends.at(-1)?.y ?? 0) - (height - pad.bottom - 4);
  if (over > 0) for (let k = ends.length - 1; k >= 0; k--) ends[k].y = Math.min(ends[k].y, height - pad.bottom - 4 - (ends.length - 1 - k) * 36);

  const marker = hover ?? (time && time > 0 ? time : null);
  const track = (e: PointerEvent<SVGSVGElement>) => {
    const s = ((e.clientX - e.currentTarget.getBoundingClientRect().left - pad.left) / (width - pad.left - pad.right)) * LASTS;
    setHover(s < -3 || s > LASTS + 3 ? null : Math.min(LASTS, Math.max(0, s)));
  };

  return (
    <figure>
      <div ref={box} className="relative [contain:inline-size]">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`People crushed over ${LASTS} seconds. ${lines.map((l) => `${l.key}: ${l.curve.at(-1) ?? 0}`).join(". ")}.`}
          onPointerMove={track}
          onPointerLeave={() => setHover(null)}
          className="block touch-pan-y"
        >
          {Array.from({ length: top / step + 1 }, (_, k) => k * step).map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={t ? INK.grid : INK.axis} />
              <text x={pad.left - 8} y={y(t) + 5} textAnchor="end" fontSize="13.5" fill={INK.dim} className="tabular-nums">{number(t)}</text>
            </g>
          ))}
          {[0, 30, 60, 90, 120, 150].filter((_, k) => !narrow || k % 2 === 0).map((s) => (
            <text key={s} x={x(s)} y={height - 9} textAnchor="middle" fontSize="13.5" fill={INK.dim} className="tabular-nums">{clock(s)}</text>
          ))}
          <line x1={x(at)} x2={x(at)} y1={pad.top - 6} y2={y(0)} stroke={INK.dim} strokeDasharray="3 4" />
          <text x={x(at)} y={pad.top - 11} textAnchor={at < 40 ? "start" : "middle"} fontSize="13.5" fill={INK.dim}>Announcement</text>
          {lines.map((l) => (
            <path
              key={l.key}
              d={l.curve.map((n, s) => `${s ? "L" : "M"}${x(s).toFixed(1)} ${y(n).toFixed(1)}`).join("")}
              fill="none"
              stroke={l.color}
              strokeWidth="2.25"
              strokeLinejoin="round"
            />
          ))}
          {ends.map(({ l, y: at }) => (
            <g key={l.key}>
              <circle cx={x(l.curve.length - 1)} cy={y(l.curve.at(-1) ?? 0)} r="5" fill={l.color} stroke={INK.surface} strokeWidth="2" />
              <text x={x(LASTS) + 13} y={at + 3} fontSize="19" fontWeight="600" fill={INK.text} className="tabular-nums">{number(l.curve.at(-1) ?? 0)}</text>
              <text x={x(LASTS) + 13} y={at + 19} fontSize="14" fill={INK.dim}>{l.key}</text>
            </g>
          ))}
          {marker !== null && (
            <g pointerEvents="none">
              <line x1={x(marker)} x2={x(marker)} y1={pad.top} y2={y(0)} stroke={INK.dim} />
              {lines.map((l) => <circle key={l.key} cx={x(marker)} cy={y(valueAt(l, marker))} r="4.5" fill={l.color} stroke={INK.surface} strokeWidth="2" />)}
            </g>
          )}
        </svg>
        {hover !== null && (
          <div
            className="pointer-events-none absolute top-6 z-10 min-w-40 rounded-lg border border-rule bg-card px-3 py-2 text-[15px] shadow-lg"
            style={hover < LASTS / 2 ? { left: x(hover) + 12 } : { right: width - x(hover) + 12 }}
          >
            <p className="font-medium tabular-nums">{clock(hover)}</p>
            {lines.map((l) => (
              <p key={l.key} className="mt-1 flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: l.color }} />
                {l.key}
                <b className="ml-auto pl-3 font-semibold tabular-nums">{number(valueAt(l, hover))}</b>
              </p>
            ))}
          </div>
        )}
      </div>
      <details className="mt-2 text-text-dim">
        <summary className="w-fit underline-offset-4 hover:underline">Show as a table</summary>
        <table className="mt-3 w-full max-w-md text-left tabular-nums">
          <thead>
            <tr>
              <th className="py-1 font-medium">Time</th>
              {lines.map((l) => <th key={l.key} className="font-medium">{l.key}</th>)}
            </tr>
          </thead>
          <tbody className="text-text">
            {Array.from({ length: LASTS / 15 + 1 }, (_, k) => k * 15).map((s) => (
              <tr key={s} className="border-t border-rule">
                <td className="py-1">{clock(s)}</td>
                {lines.map((l) => <td key={l.key}>{number(valueAt(l, s))}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
