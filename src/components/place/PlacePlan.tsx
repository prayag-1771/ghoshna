import { useMemo } from "react";
import { cn } from "@/lib/cn";
import { metres } from "@/lib/format";
import { pandal, type PandalSizes } from "@/sim/place";

type Size = keyof PandalSizes;

/**
 * The place from above, drawn to scale. It is turned the same way round as the
 * 3D stage: the lane at the bottom, the main road on the right.
 */
export function PlacePlan({
  sizes,
  measures = false,
  active,
  className,
}: {
  sizes: PandalSizes;
  /** Draws a line with its length on everything that was measured. */
  measures?: boolean;
  /** The measurement being filled in. */
  active?: Size | null;
  className?: string;
}) {
  const { place, dots } = useMemo(() => {
    const place = pandal(sizes);
    // One dot for every five people, spread evenly instead of at random.
    const dots = place.crowd.flatMap(({ rect: r, count }) => {
      const n = Math.max(1, Math.round(count / 5));
      const [w, h] = [r.x1 - r.x0 - 0.8, r.y1 - r.y0 - 0.8];
      const across = Math.max(1, Math.round(Math.sqrt((n * w) / h)));
      const rows = Math.ceil(n / across);
      return Array.from({ length: n }, (_, k) => ({
        x: r.x0 + 0.4 + (((k % across) + 0.5 + ((Math.floor(k / across) % 2) - 0.5) * 0.4) / across) * w,
        y: r.y0 + 0.4 + ((Math.floor(k / across) + 0.5) / rows) * h,
      }));
    });
    return { place, dots };
  }, [sizes]);
  const { w, h, open } = place;
  const [lane, gate, hall, side, out] = open;
  const X = (x: number) => w - x;
  const Y = (y: number) => h - y;
  const box = (r: (typeof open)[number]) => ({ x: X(r.x1), y: Y(r.y1), width: r.x1 - r.x0, height: r.y1 - r.y0 });

  const across = (id: Size, x0: number, x1: number, y: number, text: string, below = false) => (
    <Measure key={id} on={active === id} x0={X(x1)} x1={X(x0)} y0={Y(y)} y1={Y(y)} text={text} dy={below ? 1.75 : -0.7} />
  );
  const along = (id: Size, x: number, y0: number, y1: number, text: string, left = false) => (
    <Measure key={id} on={active === id} x0={X(x)} x1={X(x)} y0={Y(y1)} y1={Y(y0)} text={text} dx={left ? -0.6 : 0.6} />
  );

  return (
    <svg
      viewBox={measures ? `-1.5 -3.4 ${w + 4.5} ${h + 5}` : `-0.5 -0.5 ${w + 1} ${h + 1}`}
      role="img"
      aria-label={`Plan: a lane ${sizes.lane} m wide, a way in ${sizes.gate} m wide, a hall of ${sizes.hallWidth} by ${sizes.hallDepth} m and a way out ${sizes.exit} m wide.`}
      className={cn("h-auto w-full", className)}
    >
      <g fill="#e4dfd2" stroke="none">
        {open.map((r, k) => <rect key={k} {...box(r)} />)}
      </g>
      <rect {...box(hall)} fill="#ecd9c9" />
      <g fill="#8b7f69">
        {dots.map((d, k) => <circle key={k} cx={X(d.x)} cy={Y(d.y)} r="0.26" />)}
      </g>
      {/* Walls: everything around the open ground */}
      <g fill="none" stroke="#25231c" strokeWidth="0.32" strokeLinejoin="round" strokeLinecap="square">
        <path d={path([[X(gate.x0), Y(lane.y1)], [X(gate.x0), Y(hall.y0)], [X(hall.x0), Y(hall.y0)], [X(hall.x0), Y(hall.y1)], [X(hall.x1), Y(hall.y1)], [X(hall.x1), Y(side.y1)], [X(out.x1), Y(side.y1)], [X(out.x1), Y(lane.y1)]])} />
        <path d={path([[X(gate.x1), Y(lane.y1)], [X(gate.x1), Y(hall.y0)], [X(hall.x1), Y(hall.y0)], [X(hall.x1), Y(side.y0)], [X(out.x0), Y(side.y0)], [X(out.x0), Y(lane.y1)]])} />
        <path d={path([[X(0), Y(lane.y1)], [X(gate.x0), Y(lane.y1)]])} />
        <path d={path([[X(gate.x1), Y(lane.y1)], [X(out.x0), Y(lane.y1)]])} />
        <path d={path([[X(out.x1), Y(lane.y1)], [X(w), Y(lane.y1)]])} />
        <path d={path([[X(0), Y(lane.y0)], [X(w), Y(lane.y0)]])} />
      </g>
      <g fill="#656055" fontSize="1.7" textAnchor="middle">
        <text x={X((hall.x0 + hall.x1) / 2)} y={Y(hall.y1) + 2.5} fill="#25231c" fontWeight="600" stroke="#ecd9c9" strokeWidth="0.7" paintOrder="stroke">Hall</text>
        {!measures && <text x={X(7)} y={Y(lane.y1) - 0.9}>Lane</text>}
      </g>
      {measures && (
        <g>
          {across("hallWidth", hall.x0, hall.x1, hall.y1 + 1, metres(sizes.hallWidth))}
          {along("hallDepth", hall.x0 - 1, hall.y0, hall.y1, metres(sizes.hallDepth))}
          {along("passage", gate.x0 - 1, lane.y1, hall.y0, metres(sizes.passage))}
          {across("gate", gate.x0, gate.x1, lane.y1 - 0.9, metres(sizes.gate), true)}
          {across("exit", out.x0, out.x1, lane.y1 - 0.9, metres(sizes.exit), true)}
          {along("lane", 1.6, lane.y0, lane.y1, metres(sizes.lane), true)}
          <text x={X(1.6)} y={Y(lane.y1) - 0.9} fontSize="1.6" fill="#656055" textAnchor="end">Main road →</text>
        </g>
      )}
    </svg>
  );
}

const path = (points: number[][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");

function Measure({ x0, x1, y0, y1, text, dx = 0, dy = 0, on }: { x0: number; x1: number; y0: number; y1: number; text: string; dx?: number; dy?: number; on: boolean }) {
  const colour = on ? "#b63d12" : "#656055";
  const flat = y0 === y1;
  return (
    <g stroke={colour} strokeWidth={on ? 0.3 : 0.16} fill={colour}>
      <line x1={x0} x2={x1} y1={y0} y2={y1} />
      {[[x0, y0], [x1, y1]].map(([x, y], k) => (
        <line key={k} x1={flat ? x : x - 0.5} x2={flat ? x : x + 0.5} y1={flat ? y - 0.5 : y} y2={flat ? y + 0.5 : y} />
      ))}
      <text
        x={(x0 + x1) / 2 + dx}
        y={(y0 + y1) / 2 + (flat ? dy : 0.6)}
        textAnchor={flat ? "middle" : dx > 0 ? "start" : "end"}
        fontSize={on ? 2.1 : 1.8}
        fontWeight="600"
        stroke="#fcfbf7"
        strokeWidth="0.7"
        paintOrder="stroke"
      >
        {text}
      </text>
    </g>
  );
}
