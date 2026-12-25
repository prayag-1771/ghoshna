"use client";

import { useState } from "react";
import { useWidth } from "@/hooks/useWidth";

export interface Point {
  x: number;
  ours: number;
  measured: number;
}

const OURS = "#2f7fc4";
const MEASURED = "#8a8272";

/** What people did in a laboratory, as a line, and what our crowd does, as dots. */
export function Compare({
  title,
  points,
  line,
  xs,
  ys,
  x: xName,
  y: yName,
  digits = 1,
}: {
  title: string;
  points: Point[];
  /** The measured line, finely drawn. */
  line: [number, number][];
  /** Marks on the axes. The first and last one are the ends. */
  xs: number[];
  ys: number[];
  x: string;
  y: string;
  digits?: number;
}) {
  const [box, width] = useWidth<HTMLDivElement>(480);
  const [at, setAt] = useState<number | null>(null);
  const height = 290;
  const pad = { top: 16, right: 14, bottom: 52, left: 40 };
  const x = (v: number) => pad.left + ((v - xs[0]) / (xs.at(-1)! - xs[0])) * (width - pad.left - pad.right);
  const y = (v: number) => height - pad.bottom - ((v - ys[0]) / (ys.at(-1)! - ys[0])) * (height - pad.top - pad.bottom);
  const near = (px: number) => points.reduce((best, p, k) => (Math.abs(x(p.x) - px) < Math.abs(x(points[best].x) - px) ? k : best), 0);
  const chosen = at === null ? null : points[at];

  return (
    <figure>
      <figcaption className="mb-1 text-lg font-semibold">{title}</figcaption>
      <p className="flex flex-wrap gap-x-5 text-text-dim">
        <span className="flex items-center gap-2"><i aria-hidden className="h-0.5 w-5" style={{ background: MEASURED }} /> Measured{chosen && <b className="font-semibold text-text tabular-nums">{chosen.measured.toFixed(2)}</b>}</span>
        <span className="flex items-center gap-2"><i aria-hidden className="size-2.5 rounded-full" style={{ background: OURS }} /> Ours{chosen && <b className="font-semibold text-text tabular-nums">{chosen.ours.toFixed(2)}</b>}</span>
      </p>
      <div ref={box} className="mt-2 [contain:inline-size]">
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${title}. ${points.map((p) => `At ${p.x}: measured ${p.measured.toFixed(2)}, ours ${p.ours.toFixed(2)}`).join(". ")}.`}
          className="block touch-pan-y"
          onPointerMove={(e) => setAt(near(e.clientX - e.currentTarget.getBoundingClientRect().left))}
          onPointerDown={(e) => setAt(near(e.clientX - e.currentTarget.getBoundingClientRect().left))}
          onPointerLeave={() => setAt(null)}
        >
          {ys.map((v) => (
            <g key={v}>
              <line x1={pad.left} x2={width - pad.right} y1={y(v)} y2={y(v)} stroke={v === ys[0] ? "#bdb7a8" : "#e6e2d7"} />
              <text x={pad.left - 8} y={y(v) + 5} textAnchor="end" fontSize="14" fill="var(--color-text-dim)">{v.toFixed(digits)}</text>
            </g>
          ))}
          {xs.map((v) => <text key={v} x={x(v)} y={height - pad.bottom + 20} textAnchor="middle" fontSize="14" fill="var(--color-text-dim)">{v}</text>)}
          <text x={(pad.left + width - pad.right) / 2} y={height - 8} textAnchor="middle" fontSize="15" fill="var(--color-text)">{xName}</text>
          {chosen && <line x1={x(chosen.x)} x2={x(chosen.x)} y1={pad.top} y2={y(ys[0])} stroke="#c9c3b4" />}
          <path d={line.map(([a, b], k) => `${k ? "L" : "M"}${x(a).toFixed(1)} ${y(b).toFixed(1)}`).join("")} fill="none" stroke={MEASURED} strokeWidth="2.25" strokeLinecap="round" />
          {points.map((p, k) => <circle key={p.x} cx={x(p.x)} cy={y(p.ours)} r={k === at ? 7 : 5.5} fill={OURS} stroke="var(--color-card)" strokeWidth="2" />)}
        </svg>
      </div>
      <p className="mt-1 text-[15px] text-text-dim">Up: {yName}</p>
      <details className="mt-1 text-text-dim">
        <summary className="w-fit underline-offset-4 hover:underline">Show as a table</summary>
        <table className="mt-2 w-full max-w-sm text-left tabular-nums">
          <thead><tr>{[xName, "Measured", "Ours", "Off by"].map((h) => <th key={h} className="py-1 pr-3 align-bottom font-medium">{h}</th>)}</tr></thead>
          <tbody className="text-text">
            {points.map((p) => (
              <tr key={p.x} className="border-t border-rule">
                <td className="py-1">{p.x}</td><td>{p.measured.toFixed(2)}</td><td>{p.ours.toFixed(2)}</td><td>{Math.round((p.ours / p.measured - 1) * 100)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
