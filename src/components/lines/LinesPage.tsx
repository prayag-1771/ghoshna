"use client";

import { LoaderCircle, Printer, Square, Volume2 } from "lucide-react";
import { ICONS, ORDER } from "@/components/check/Situations";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useSearch } from "@/hooks/useSearch";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/cn";
import { number } from "@/lib/format";
import { language } from "@/lib/languages";
import { useGround, type SavedPlace } from "@/lib/places";
import { instructionOf, slot, useReady, type Ready } from "@/lib/ready";
import { linesFor } from "@/lib/words";
import { SITUATIONS } from "@/sim/situation";

/** One sheet of paper with what to say, for everything that can happen. */
export function LinesPage({ place: saved }: { place: SavedPlace }) {
  const place = useGround(saved);
  const ready = useReady(saved);
  const { progress, problem, search, stop } = useSearch(saved, place);
  const sound = useSound();
  const missing = ORDER.filter((id) => !ready[slot(id)]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold">
            Ready lines <span className="hidden print:inline">for {saved.name}</span>
          </h2>
          <p className="mt-2 text-lg text-text-dim">
            One announcement for everything that can happen, checked on your crowd. They are recorded, so they play without the internet too. Print the
            sheet and keep it next to the microphone.
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {progress ? (
            <Button look="outline" onClick={stop}>Stop</Button>
          ) : (
            <>
              {missing.length > 0 && <Button onClick={() => search(missing)}>Work out {missing.length === ORDER.length ? "all five" : `the missing ${missing.length}`}</Button>}
              {missing.length < ORDER.length && (
                <Button look="outline" onClick={() => window.print()}>
                  <Printer className="size-4.5" /> Print the sheet
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <p role="alert" className="mt-3 text-before empty:hidden">{problem}</p>

      <ul className="mt-6 divide-y divide-rule rounded-card border border-rule bg-card">
        {ORDER.map((id) => {
          const Icon = ICONS[id];
          const line = ready[slot(id)];
          const mine = progress?.situation === id ? progress : null;
          return (
            <li key={id} className="grid gap-x-6 gap-y-4 break-inside-avoid p-5 sm:p-6 md:grid-cols-[11rem_minmax(0,1fr)]">
              <h3 className="flex items-center gap-3 self-start text-xl font-semibold md:flex-col md:items-start">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-text text-bone"><Icon className="size-5.5" aria-hidden /></span>
                {SITUATIONS[id].name}
              </h3>
              {line ? (
                <Line saved={saved} line={line} sound={sound} name={id} fire={id === "fire"} onAgain={progress ? undefined : () => search([id])} />
              ) : mine ? (
                <div role="status" className="self-center">
                  <p className="flex items-center gap-2.5"><LoaderCircle className="size-5 animate-spin" /> {mine.tried < mine.of ? `Tried ${mine.tried} of ${mine.of} announcements` : "Trying the best ones again, harder"}</p>
                  <div className="mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-paper">
                    <div className="h-full rounded-full bg-after transition-[width] duration-300" style={{ width: `${(mine.tried / mine.of) * 100}%` }} />
                  </div>
                </div>
              ) : (
                <p className="self-center text-text-dim">
                  {progress ? "Waiting for its turn." : "Not worked out yet for this place."}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-text-dim">
        These numbers are for the moment you press play within a few seconds. The later it is said, the less it helps.{" "}
        <ButtonLink href={`/places/${saved.id}`} look="text" className="no-print">Compare it yourself</ButtonLink>
      </p>
    </div>
  );
}

function Line({ saved, line, sound, name, fire, onAgain }: { saved: SavedPlace; line: Ready; sound: ReturnType<typeof useSound>; name: string; fire: boolean; onAgain?: () => void }) {
  const instruction = instructionOf(line.id);
  if (!line.id)
    return (
      <div className="self-center">
        <p className="text-xl font-medium">{line.before <= 3 ? "No announcement needed." : "No announcement helps here."}</p>
        <p className="mt-1 text-text-dim">
          {line.before <= 3
            ? "The crowd copes on its own, and none of the announcements tried makes it safer."
            : `${number(line.before)} people get caught in a crush whatever is said. Let fewer people in, or make the way in wider.`}
        </p>
      </div>
    );
  const spoken = saved.tongues.flatMap((t) => {
    const lines = linesFor(instruction, t.code);
    return lines ? [{ code: t.code, lines }] : [];
  });
  const files = spoken.flatMap((s) => s.lines.map((l) => l.file));
  const seconds = Math.round(spoken.reduce((s, t) => s + t.lines.reduce((a, l) => a + l.seconds + 0.5, 0), 0));
  const on = sound.playing === name;
  return (
    <div>
      {spoken.length ? (
        <ul className="space-y-3">
          {spoken.map(({ code, lines }, k) => (
            <li key={code} lang={code.slice(0, 2)}>
              <p className={cn("text-pretty", k ? "text-lg text-text-dim print:text-text" : "text-2xl leading-snug font-medium")}>{lines.map((l) => l.text).join(" ")}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-2xl leading-snug font-medium">{instruction.parts.map((p) => p.text).join(". ")}.</p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        {files.length > 0 && (
          <Button className="no-print" onClick={() => (on ? sound.stop() : sound.play(name, files).catch(() => {}))}>
            {on ? <Square className="size-4" fill="currentColor" /> : <Volume2 className="size-5" />}
            {on ? "Stop" : spoken.length > 1 ? `Play it in ${spoken.length} languages` : `Play it in ${language(spoken[0].code).name}`}
          </Button>
        )}
        <p>
          <b className="text-xl font-semibold tabular-nums">{number(line.before)} → {number(line.after)}</b>{" "}
          <span className="text-text-dim">
            {fire ? "caught in a crush or still inside" : "caught in a crush"}
            {seconds > 0 && `, ${seconds} s to say`}
          </span>
        </p>
        {onAgain && (
          <button type="button" onClick={onAgain} className="no-print min-h-11 text-text-dim underline underline-offset-4 hover:text-text">
            Work it out again
          </button>
        )}
      </div>
    </div>
  );
}
