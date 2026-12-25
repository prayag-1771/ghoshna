"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { CrowdScene, Tag } from "@/lib/crowdScene";
import type { Place } from "@/sim/place";
import type { Recording } from "@/sim/run";

export interface Showing {
  recording?: Recording;
  /** Seconds into the run. */
  time: number;
  /** From when to when the loudspeakers talk. */
  speaking?: [number, number] | null;
  /** Colours the rings: words that work, or not. */
  good?: boolean;
  raining?: boolean;
  /** Something else is in front of it. */
  covered?: boolean;
}

/**
 * A place in 3D with everybody in it. It only draws while it is on screen, and
 * holds the walking still for people who ask for less motion.
 */
export function CrowdStage({
  place,
  showing,
  label,
  orbit = false,
  tags = true,
  insetTop = 0,
  insetBottom = 0,
  className,
}: {
  place: Place;
  showing: Showing;
  /** What the picture shows, for people who can't see it. */
  label: string;
  orbit?: boolean;
  tags?: boolean;
  insetTop?: number;
  insetBottom?: number;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CrowdScene | null>(null);
  const latest = useRef({ place, showing });
  const spots = useRef<Record<string, HTMLDivElement | null>>({});
  const [names, setNames] = useState<Tag[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");

  useEffect(() => {
    latest.current = { place, showing };
    if (scene.current) show(scene.current, showing);
  }, [place, showing]);

  useEffect(() => {
    if (!scene.current) return;
    scene.current.setPlace(place);
    setNames(scene.current.tagList());
  }, [place]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let live = true;
    const cleanups: (() => void)[] = [];
    import("@/lib/crowdScene")
      .then(({ CrowdScene }) => {
        if (!live) return;
        const stage = new CrowdScene(element, {
          orbit,
          inset: [insetTop, insetBottom],
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          onTags: (all) => {
            for (const { id, x, y, shown } of all) {
              const tag = spots.current[id];
              if (!tag) continue;
              const half = tag.offsetWidth / 2 + 8;
              const left = Math.min(Math.max(x, half), element.clientWidth - half);
              tag.style.transform = `translate(${left.toFixed(1)}px, ${Math.max(16, y).toFixed(1)}px) translate(-50%, -50%)`;
              tag.style.opacity = shown ? "1" : "0";
            }
          },
        });
        scene.current = stage;
        stage.setPlace(latest.current.place);
        show(stage, latest.current.showing);
        stage.resize();
        const resize = new ResizeObserver(() => stage.resize());
        resize.observe(element);
        // A quick scroll can report leaving and coming back at once. The last one is how things are now.
        const seen = new IntersectionObserver((changes) => stage.setVisible(changes.at(-1)!.isIntersecting));
        seen.observe(element);
        cleanups.push(() => resize.disconnect(), () => seen.disconnect(), () => stage.dispose());
        setNames(stage.tagList());
        setState("ready");
      })
      .catch(() => live && setState("flat"));
    return () => {
      live = false;
      cleanups.forEach((clean) => clean());
      scene.current = null;
    };
  }, [orbit, insetTop, insetBottom]);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {state === "flat" ? (
        <p className="grid h-full place-items-center px-6 text-center text-bone-dim">
          This browser can&apos;t draw in 3D. The numbers below still work.
        </p>
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label={label}
          className={cn(
            "absolute inset-0 size-full transition-opacity duration-700",
            state === "ready" ? "opacity-100" : "opacity-0",
            orbit && "cursor-grab active:cursor-grabbing",
          )}
        />
      )}
      {tags && state === "ready" && (
        <div aria-hidden className="pointer-events-none absolute inset-0 text-sm">
          {names.map((name) => (
            <div
              key={name.id}
              ref={(e) => {
                spots.current[name.id] = e;
              }}
              className="absolute top-0 left-0 rounded-md border border-ink-600 bg-ink-950/85 px-2 py-0.5 whitespace-nowrap text-bone-dim will-change-transform"
            >
              {name.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function show(scene: CrowdScene, { recording, time, speaking = null, good = false, raining = false, covered = false }: Showing) {
  scene.setRecording(recording);
  scene.time = time;
  scene.speaking = speaking;
  scene.good = good;
  scene.raining = raining;
  scene.covered = covered;
}
