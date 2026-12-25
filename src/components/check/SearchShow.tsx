"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CrowdStage } from "@/components/CrowdStage";
import { Button } from "@/components/ui/Button";
import { usePlayback } from "@/hooks/usePlayback";
import { cn } from "@/lib/cn";
import { nobody, number } from "@/lib/format";
import type { Tongue } from "@/lib/places";
import { Wall, type Tile } from "@/lib/wall";
import { meaning, speechOf, total } from "@/lib/words";
import { find, type Checked, type Scene } from "@/sim/check";
import { instructions, type Instruction } from "@/sim/instructions";
import { FINE } from "@/sim/room";
import { LASTS, SPOKEN } from "@/sim/run";
import { SITUATIONS } from "@/sim/situation";
import { SayThis } from "./SayThis";

export interface Best {
  instruction: Instruction;
  checked: Checked;
  tried: number;
}

/**
 * Fills the screen with the search while it runs. Every square is a real run on
 * this computer, so it takes as long as it takes.
 */
export function SearchShow({
  scene,
  tongues,
  silence,
  onDone,
  onClose,
}: {
  scene: Scene;
  tongues: Tongue[];
  silence: Checked;
  /** The best words found, also when the viewer has already left. */
  onDone: (best: Best) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const plot = useRef<HTMLDivElement>(null);
  const tried = useRef<HTMLElement>(null);
  const safe = useRef<HTMLElement>(null);
  const trying = useRef<HTMLParagraphElement>(null);
  const [step, setStep] = useState<"search" | "check" | "best">("search");
  const [best, setBest] = useState<Best | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const box = dialog.current!;
    if (!box.open) box.showModal();
    document.documentElement.style.overflow = "hidden";
    const stopped = new AbortController();
    const speak = (instruction: Instruction) => speechOf(instruction, tongues, scene.situation);
    const all = instructions(scene.place, SITUATIONS[scene.situation]);
    const tiles = new Map<string, Tile>(all.map((i) => [i.id, { text: meaning(i) }]));
    const put = (at: { current: HTMLElement | null }, text: string) => {
      if (at.current && at.current.textContent !== text) at.current.textContent = text;
    };
    const wall = new Wall({
      canvas: canvas.current!,
      stage: stage.current!,
      plot: plot.current!,
      place: scene.place,
      tiles: [...tiles.values()],
      silence: { crushed: total(silence) },
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onFrame: (now) => {
        put(tried, number(now.tried));
        put(safe, number(now.safe));
        put(trying, now.text);
      },
    });
    (async () => {
      const found = await find(
        scene,
        (one) => {
          tiles.get(one.instruction.id)!.tried = one;
        },
        speak,
        stopped.signal,
        (short) => {
          for (const { instruction } of short) tiles.get(instruction.id)!.short = true;
          setStep("check");
        },
      );
      wall.dispose();
      setBest(found);
      setStep("best");
      done.current(found);
    })().catch((error: Error) => {
      if (error.name !== "AbortError") setProblem("The search stopped because of a problem on this page. Please close it and try again.");
    });
    return () => {
      stopped.abort();
      wall.dispose();
      document.documentElement.style.overflow = "";
      box.close();
    };
    // One search per opening. What it searches doesn't change while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label="Searching for an announcement that works"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="graph-dark fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden text-bone"
    >
      <canvas ref={canvas} aria-hidden className={cn("pointer-events-none absolute inset-0 z-10 size-full transition-opacity duration-500", best && "opacity-0")} />
      <div className={cn("relative flex h-full flex-col", best && "invisible")}>
        <header className="flex items-start justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-6">
          <div>
            <h2 className="text-xl font-semibold sm:text-3xl">
              {step === "search" ? "Every square is a different announcement" : "Trying the best ones again"}
            </h2>
            <p className="mt-1 text-bone-dim">
              {step === "search"
                ? "Its number is how many people get caught in a crush when few of them listen. Green is three or fewer."
                : "Now with many people listening too, and all of it with another crowd."}
            </p>
          </div>
          <Button look="ghost" size="sm" onClick={onClose}>Stop</Button>
        </header>
        <div ref={stage} className="min-h-0 flex-1 max-sm:mx-2 max-sm:mt-3 sm:mx-6 sm:mt-4" />
        <div className="border-t border-ink-700 bg-ink-950/70 px-4 py-4 sm:px-8 sm:py-5">
          <div className="grid gap-x-12 gap-y-3 sm:grid-cols-[minmax(24rem,32rem)_1fr]">
            <div>
              <dl className="flex gap-x-10 sm:gap-x-14">
                <Stat label="Announcements tried" value={tried} />
                <Stat label="3 or fewer caught" value={safe} lit />
              </dl>
              <p ref={trying} aria-hidden className="mt-3 line-clamp-2 h-11 text-[15px] leading-snug text-bone-dim" />
              <p role="alert" className="text-before-lit empty:hidden">{problem}</p>
            </div>
            <div className="flex min-w-0 gap-4">
              <div ref={plot} aria-hidden className="h-16 min-w-0 flex-1 sm:h-28" />
              <p className="w-32 self-center text-[15px] text-bone-dim max-sm:hidden">Each dot is an announcement. The dashed line is saying nothing.</p>
            </div>
          </div>
        </div>
      </div>
      {best && <Answer scene={scene} best={best} silence={silence} tongues={tongues} onClose={onClose} />}
    </dialog>
  );
}

function Stat({ label, value, lit }: { label: string; value: React.Ref<HTMLElement>; lit?: boolean }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="mt-1 text-bone-dim">{label}</dt>
      <dd ref={value} className={cn("min-w-[2ch] text-4xl leading-none font-semibold tabular-nums sm:text-6xl", lit && "text-after-lit")} />
    </div>
  );
}

/** Without jumping there: the heading should be seen first. */
const focus = (button: HTMLButtonElement | null) => button?.focus({ preventScroll: true });

function Answer({ scene, best, silence, tongues, onClose }: { scene: Scene; best: Best; silence: Checked; tongues: Tongue[]; onClose: () => void }) {
  const at = scene.at ?? SPOKEN;
  const { time, restart, done } = usePlayback(LASTS, 6);
  const { instruction, checked, tried } = best;
  useEffect(() => restart(at - 4), [restart, at]);
  useEffect(() => {
    if (!done) return;
    const again = setTimeout(() => restart(at - 4), 2500);
    return () => clearTimeout(again);
  }, [done, restart, at]);
  const showing = useMemo(
    () => ({
      recording: checked.shown.recording,
      time,
      good: true,
      speaking: [at, at + (checked.speech?.seconds ?? 0)] as [number, number],
      raining: scene.situation === "rain",
    }),
    [checked, time, at, scene.situation],
  );
  const [before, after] = [total(silence), total(checked)];
  const helps = instruction.parts.length > 0 && after < before;
  return (
    <div className="absolute inset-0 grid overflow-y-auto lg:grid-cols-[56fr_44fr] lg:items-center">
      <CrowdStage place={scene.place} showing={showing} label="The crowd after the announcement that works best" className="h-[38dvh] lg:h-full" insetTop={30} insetBottom={30} />
      <div className="px-4 pb-10 transition duration-500 sm:px-8 lg:py-10 lg:pr-14 starting:translate-y-3 starting:opacity-0">
        <h2 className="text-3xl font-semibold sm:text-5xl">{helps ? "Say this instead" : "Nothing beats staying quiet here"}</h2>
        <p className="mt-2 text-lg text-bone-dim">
          {helps
            ? after <= FINE
              ? `The best of ${tried} announcements. With few people listening or with many, ${nobody(after)} gets caught in a crush.`
              : `The best of ${tried} announcements, but not good enough on its own. Fewer people or a wider way in would do more.`
            : `${tried} announcements were tried, and none of them made this better.`}
        </p>
        {helps && (
          <div className="mt-6 rounded-card border border-ink-600 bg-ink-950/60 p-5">
            <SayThis instruction={instruction} tongues={tongues} situation={scene.situation} dark />
          </div>
        )}
        <div className="sticky bottom-0 mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-ink-700 bg-ink-900 py-4">
          <div className="min-w-56 flex-1 basis-56">
            <p className="text-4xl leading-none font-semibold tabular-nums">
              <span className="text-before-lit">{number(before)}</span>
              <span className="text-bone-dim"> → </span>
              <span className="text-after-lit">{number(after)}</span>
            </p>
            <p className="mt-1.5 text-[15px] leading-snug text-bone-dim">
              {scene.situation === "fire" ? "Caught in a crush or still inside" : "Caught in a crush"}, saying nothing against saying this. The worst of four runs.
            </p>
          </div>
          <Button ref={focus} look="accent" size="lg" className="max-sm:w-full" onClick={onClose}>
            Look at it closely <ArrowRight className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
