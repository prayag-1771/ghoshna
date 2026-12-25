"use client";

import { Square, Volume2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { useSound, type Sound } from "@/hooks/useSound";
import { cn } from "@/lib/cn";
import { language } from "@/lib/languages";
import type { Tongue } from "@/lib/places";
import { meaning, soundsOf, spokenInAll } from "@/lib/words";
import type { Instruction } from "@/sim/instructions";

/** The words that work, in every language of the crowd, ready to be played. */
export function SayThis({ instruction, tongues, situation, dark = false }: { instruction: Instruction; tongues: Tongue[]; situation: string; dark?: boolean }) {
  const spoken = spokenInAll(instruction, tongues, situation);
  const [code, setCode] = useState(spoken[0]?.code ?? tongues[0]?.code ?? "en-IN");
  const [problem, setProblem] = useState<string | null>(null);
  const sound = useSound();
  const one = spoken.find((s) => s.code === code);

  const play = (name: string, sounds: Sound[]) => {
    if (sound.playing === name) return sound.stop();
    setProblem(null);
    sound.play(name, sounds).catch((e: Error) => setProblem(e.message));
  };

  return (
    <div>
      {spoken.length > 1 && (
        <Segmented
          dark={dark}
          label="Language"
          value={code}
          onChange={setCode}
          options={spoken.map((t) => ({ value: t.code, label: language(t.code).own }))}
          className="mb-4 max-w-full overflow-x-auto"
        />
      )}
      <blockquote lang={code.slice(0, 2)} className="text-2xl leading-snug font-medium text-pretty sm:text-[1.75rem]">
        {one?.text ?? meaning(instruction)}
      </blockquote>
      {one && code !== "en-IN" && <p className={cn("mt-2", dark ? "text-bone-dim" : "text-text-dim")}>{meaning(instruction)}</p>}
      {one && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button look={dark ? "accent" : "solid"} onClick={() => play("one", soundsOf([one]))}>
            {sound.playing === "one" ? <Square className="size-4" fill="currentColor" /> : <Volume2 className="size-5" />}
            {sound.playing === "one" ? "Stop" : `Play it in ${language(code).name}`}
          </Button>
          {spoken.length > 1 && (
            <Button look={dark ? "ghost" : "outline"} onClick={() => play("all", soundsOf(spoken))}>
              {sound.playing === "all" ? <Square className="size-4" fill="currentColor" /> : <Volume2 className="size-5" />}
              {sound.playing === "all" ? "Stop" : `Play all ${spoken.length} languages`}
            </Button>
          )}
        </div>
      )}
      <p role="alert" className={cn("mt-3 empty:hidden", dark ? "text-before-lit" : "text-before")}>{problem}</p>
    </div>
  );
}
