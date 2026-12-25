"use client";

import { Square, Volume2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/cn";
import { language } from "@/lib/languages";
import type { Tongue } from "@/lib/places";
import { linesFor } from "@/lib/words";
import type { Instruction } from "@/sim/instructions";

/** The words that work, in every language of the crowd, ready to be played. */
export function SayThis({ instruction, tongues, dark = false }: { instruction: Instruction; tongues: Tongue[]; dark?: boolean }) {
  const spoken = tongues.filter((t) => linesFor(instruction, t.code));
  const [code, setCode] = useState(spoken[0]?.code ?? tongues[0]?.code ?? "en-IN");
  const [problem, setProblem] = useState<string | null>(null);
  const sound = useSound();
  const lines = linesFor(instruction, code);
  const all = spoken.flatMap((t) => linesFor(instruction, t.code)!.map((l) => l.file));

  const play = (name: string, files: string[]) => {
    if (sound.playing === name) return sound.stop();
    setProblem(null);
    sound.play(name, files).catch((e: Error) => setProblem(e.message));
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
        {lines ? lines.map((l) => l.text).join(" ") : instruction.parts.map((p) => `${p.text}.`).join(" ")}
      </blockquote>
      {code !== "en-IN" && <p className={cn("mt-2", dark ? "text-bone-dim" : "text-text-dim")}>{instruction.parts.map((p) => p.text).join(". ")}.</p>}
      {all.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          <Button look={dark ? "accent" : "solid"} onClick={() => play("one", lines!.map((l) => l.file))}>
            {sound.playing === "one" ? <Square className="size-4" fill="currentColor" /> : <Volume2 className="size-5" />}
            {sound.playing === "one" ? "Stop" : `Play it in ${language(code).name}`}
          </Button>
          {spoken.length > 1 && (
            <Button look={dark ? "ghost" : "outline"} onClick={() => play("all", all)}>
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
