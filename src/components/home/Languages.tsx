"use client";

import { Square, Volume2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/cn";
import { language, LANGUAGES } from "@/lib/languages";
import { instructionOf } from "@/lib/ready";
import shown from "@/lib/shown.json";
import { soundsOf, spokenIn } from "@/lib/words";

const BEST = instructionOf(shown.best.id);
const LINES = LANGUAGES.flatMap(({ code }) => spokenIn(BEST, code, "rain") ?? []);

/** The announcement that works, as it was recorded in every language. */
export function Languages() {
  const [code, setCode] = useState("bn-IN");
  const [problem, setProblem] = useState<string | null>(null);
  const sound = useSound();
  const line = LINES.find((l) => l.code === code)!;
  const listen = (next: string) => {
    setProblem(null);
    sound.play(next, soundsOf([LINES.find((l) => l.code === next)!])).catch((e: Error) => setProblem(e.message));
  };
  return (
    <div className="rounded-card bg-ink-900 p-5 text-bone sm:p-8">
      <blockquote lang={code.slice(0, 2)} className="min-h-[9.5rem] text-3xl leading-[1.35] font-medium text-pretty sm:min-h-[8.5rem] sm:text-4xl sm:leading-[1.35]">
        {line.text}
      </blockquote>
      <Button look="accent" size="lg" className="mt-5" onClick={() => (sound.playing ? sound.stop() : listen(code))}>
        {sound.playing ? <Square className="size-4.5" fill="currentColor" /> : <Volume2 className="size-5.5" />}
        {sound.playing ? "Stop" : `Hear it in ${language(code).name}`}
      </Button>
      <p role="alert" className="mt-3 text-before-lit empty:hidden">{problem}</p>
      <fieldset className="mt-7">
        <legend className="sr-only">Language</legend>
        <div className="flex flex-wrap gap-2">
          {LINES.map((l) => (
            <label
              key={l.code}
              lang={l.code.slice(0, 2)}
              className={cn(
                "flex h-11 cursor-pointer items-center rounded-full border px-4 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-before-lit",
                l.code === code ? "border-bone bg-bone font-medium text-ink-950" : "border-ink-600 text-bone-dim hover:border-bone-dim hover:text-bone",
              )}
            >
              <input
                type="radio"
                name="language"
                className="sr-only"
                checked={l.code === code}
                onChange={() => {
                  setCode(l.code);
                  if (sound.playing) listen(l.code);
                }}
              />
              {language(l.code).own}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
