"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CrowdStage } from "@/components/CrowdStage";
import { ButtonLink } from "@/components/ui/Button";
import { usePlayback } from "@/hooks/usePlayback";
import { cn } from "@/lib/cn";
import { clock, number } from "@/lib/format";
import { EXAMPLES, useGround } from "@/lib/places";
import { READY_AT } from "@/lib/ready";
import shown from "@/lib/shown.json";
import { fetchTape } from "@/lib/tape";
import { LASTS, type Recording } from "@/sim/run";

type Name = keyof typeof shown.runs;

/** The same crowd in the same rain. Only the words differ. */
const CHOICES: { name: Name; words: string; quote: boolean }[] = [
  { name: "nothing", words: "Say nothing", quote: false },
  { name: "said", words: shown.said.meaning, quote: true },
  { name: "best", words: "This is only rain. Everyone in the line outside, please stop where you are.", quote: true },
];
const SPOKEN: Record<Name, string | null> = { nothing: null, said: shown.said.text, best: shown.best.text };
const worst = (name: Name) => Math.max(...shown.runs[name].crushed);
/** What plays by itself: first the words that do harm, then the ones that help. */
const NEXT: Partial<Record<Name, Name>> = { said: "best" };
const START = 4;
/** Slowly while somebody speaks, then faster. */
const pace = (time: number) => (time < READY_AT + 4 ? 2.5 : 9);

export function Hero() {
  const place = useGround(EXAMPLES[0]);
  const [name, setName] = useState<Name>("said");
  const [tapes, setTapes] = useState<Partial<Record<Name, Recording>>>({});
  const [failed, setFailed] = useState(false);
  const [alone, setAlone] = useState(true);
  const { time, playing, done, toggle, restart, seek } = usePlayback(LASTS, pace, START);
  const asked = useRef(new Set<Name>());

  // The one on show first, then the others while nobody waits for them.
  useEffect(() => {
    for (const one of [name, ...CHOICES.map((c) => c.name).filter((c) => c !== name)]) {
      if (asked.current.has(one)) continue;
      if (one !== name && !tapes[name]) break;
      asked.current.add(one);
      fetchTape(one).then(
        (tape) => setTapes((all) => ({ ...all, [one]: tape })),
        () => {
          asked.current.delete(one);
          if (one === name) setFailed(true);
        },
      );
    }
  }, [name, tapes]);

  // Starts as soon as the crowd is there. People who ask for less motion get the last moment instead.
  const there = !!tapes[name];
  useEffect(() => {
    if (!there) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) seek(LASTS);
    else restart(START);
  }, [there, name, restart, seek]);

  useEffect(() => {
    const next = NEXT[name];
    if (!done || !alone || !next || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wait = setTimeout(() => setName(next), 2600);
    return () => clearTimeout(wait);
  }, [done, alone, name]);

  const run = shown.runs[name];
  const caught = run.curve[Math.min(run.curve.length - 1, Math.floor(time))] ?? 0;
  const spoken = SPOKEN[name];
  const showing = useMemo(
    () => ({
      recording: tapes[name],
      time,
      speaking: run.seconds ? ([READY_AT, READY_AT + run.seconds] as [number, number]) : null,
      good: name === "best",
      raining: true,
    }),
    [tapes, name, time, run.seconds],
  );

  return (
    <section className="graph-dark overflow-hidden text-bone">
      <div className="mx-auto grid max-w-7xl items-end gap-x-12 gap-y-5 px-4 pt-9 sm:px-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:pt-10">
        <h1 className="text-[2.6rem] leading-[1.02] font-semibold tracking-[-0.025em] sm:text-5xl md:text-6xl lg:text-[3.1rem] xl:text-[3.9rem]">
          Try the announcement before the crowd hears it
        </h1>
        <div>
          <p className="max-w-lg text-lg leading-relaxed text-bone-dim">
            Say it to a simulated crowd in your own pandal, temple or station first. See who gets caught in a crush, and get words that keep people
            safe, in their languages.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink href="/places/kolkata" look="accent" size="lg">Try your own words</ButtonLink>
            <ButtonLink href="/places/new" look="ghost" size="lg">Add your place</ButtonLink>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-3 max-w-[100rem]">
        <div className="pointer-events-none relative inset-x-0 top-0 z-10 mx-auto flex max-w-7xl items-end justify-between gap-4 px-4 sm:absolute sm:items-start sm:px-6">
          <p className="mt-4 flex items-end gap-3 sm:mt-6 sm:block">
            <span className={cn("block text-6xl leading-[0.8] sm:leading-none font-semibold tabular-nums transition-colors sm:text-8xl", caught > 3 ? "text-[#ff7a55]" : name === "best" && time > 60 ? "text-after-lit" : "text-bone")}>
              {number(caught)}
            </span>
            <span className="block leading-none text-bone-dim sm:mt-1 sm:leading-normal">caught in<br className="sm:hidden" /> a crush</span>
          </p>
          <p className="text-right text-[15px] leading-none text-bone-dim tabular-nums sm:mt-6">
            {time >= 5 ? `${clock(time - 5)} into the rain` : "The rain begins"}
          </p>
        </div>
        <CrowdStage
          place={place}
          showing={showing}
          label={`A pandal from above in heavy rain. ${CHOICES.find((c) => c.name === name)!.words} ${caught} people caught in a crush.`}
          insetTop={16}
          insetBottom={24}
          className="stage-fade h-[330px] sm:h-[400px] lg:h-[max(360px,min(100svh-29rem,640px))]"
        />
        {spoken && time >= READY_AT && time < READY_AT + 34 && (
          <p lang="bn" className="pointer-events-none absolute inset-x-4 bottom-3 mx-auto w-fit max-w-2xl rounded-lg bg-ink-950/90 px-4 py-2 text-center text-lg leading-snug text-balance sm:text-xl">
            {spoken}
          </p>
        )}
        {failed && !there && (
          <p className="absolute inset-x-4 bottom-4 text-center text-bone-dim">The crowd could not be loaded. The results below are the real ones.</p>
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-1 pb-8 sm:px-6 sm:pb-10">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="text-lg font-medium">Same crowd, same rain. Which one would you have said?</h2>
          <button
            type="button"
            onClick={() => {
              setAlone(false);
              if (done) restart(START);
              else toggle();
            }}
            disabled={!there}
            className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-ink-600 px-4 transition-colors hover:border-bone-dim disabled:opacity-50"
          >
            {playing ? <Pause className="size-4" fill="currentColor" /> : done ? <RotateCcw className="size-4" /> : <Play className="size-4" fill="currentColor" />}
            {playing ? "Pause" : done ? "Again" : "Play"}
          </button>
        </div>
        <fieldset>
          <legend className="sr-only">What the crowd hears</legend>
          <div className="grid gap-2 md:grid-cols-[minmax(0,3fr)_minmax(0,5fr)_minmax(0,6fr)]">
            {CHOICES.map((c) => {
              const on = c.name === name;
              const most = worst(c.name);
              return (
                <label
                  key={c.name}
                  className={cn(
                    "relative flex cursor-pointer items-center justify-between gap-4 overflow-hidden rounded-card border px-4 py-3.5 transition-colors sm:px-5 md:min-h-24",
                    "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-before-lit",
                    on ? "border-bone-dim bg-ink-700" : "border-ink-600 bg-ink-950/50 hover:border-bone-dim",
                  )}
                >
                  <input
                    type="radio"
                    name="words"
                    className="sr-only"
                    checked={on}
                    onChange={() => {
                      setAlone(false);
                      setName(c.name);
                    }}
                  />
                  <span className={cn("text-lg leading-snug text-balance", !on && "text-bone-dim")}>{c.quote ? `“${c.words}”` : c.words}</span>
                  <span className={cn("shrink-0 text-4xl leading-none font-semibold tabular-nums", most > 100 ? "text-[#ff7a55]" : most ? "text-bone" : "text-after-lit")}>
                    {number(most)}
                  </span>
                  {on && <span aria-hidden className="absolute bottom-0 left-0 h-0.5 bg-amber" style={{ width: `${(time / LASTS) * 100}%` }} />}
                </label>
              );
            })}
          </div>
        </fieldset>
        <p className="mt-3 text-[15px] text-bone-dim">
          People caught in a crush after two and a half minutes, the worst of four runs. An invented pandal with {number(EXAMPLES[0].sizes.inside + EXAMPLES[0].sizes.waiting)} people
          and a way in of {EXAMPLES[0].sizes.gate} metres.
        </p>
      </div>
    </section>
  );
}
