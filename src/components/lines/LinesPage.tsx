"use client";

import { DoorClosed, LoaderCircle, Printer, Square, Volume2, type LucideIcon } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { ICONS, ORDER } from "@/components/check/Situations";
import { Kept } from "@/components/place/Kept";
import { SendPlace } from "@/components/place/SendPlace";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ROOM, useSearch, type Progress } from "@/hooks/useSearch";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/cn";
import { number } from "@/lib/format";
import { language } from "@/lib/languages";
import { useGround, type SavedPlace } from "@/lib/places";
import { instructionOf, slot, useReady, type Ready } from "@/lib/ready";
import { meaning, soundsOf, spokenInAll } from "@/lib/words";
import { FINE } from "@/sim/room";
import { SITUATIONS } from "@/sim/situation";
import { CloseGate, CrowdTable } from "./CloseGate";

/** One sheet of paper with what to say, for everything that can happen. */
export function LinesPage({ place: saved }: { place: SavedPlace }) {
  const place = useGround(saved);
  const { lines, room } = useReady(saved);
  const { progress, problem, search, stop } = useSearch(saved, place);
  const sound = useSound();
  const missing = [...ORDER.filter((id) => !lines[slot(id)]), ...(room ? [] : [ROOM])];
  // A place that was sent here starts right away.
  useEffect(() => {
    if (location.hash !== "#now") return;
    history.replaceState(null, "", location.pathname);
    void search(missing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const again = (id: string) => (progress ? undefined : () => search([id]));
  const waiting = (id: string, of: string) => <Waiting progress={progress} mine={progress?.situation === id} of={of} />;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold print:text-xl">
            Ready lines <span className="hidden print:inline">for {saved.name}</span>
          </h2>
          <p className="no-print mt-2 text-lg text-text-dim">
            One announcement for everything that can happen, and when to stop letting people in, all checked on your crowd. Print the sheet and keep it next to the microphone.
          </p>
          <Kept place={saved} advice className="no-print mt-3" />
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {progress ? (
            <Button look="outline" onClick={stop}>Stop</Button>
          ) : (
            <>
              {missing.length > 0 && <Button onClick={() => search(missing)}>{missing.length > ORDER.length ? "Work out the sheet" : "Work out what is missing"}</Button>}
              <SendPlace place={saved} />
              {missing.length <= ORDER.length && (
                <Button look="outline" onClick={() => window.print()}>
                  <Printer className="size-4.5" /> Print the sheet
                </Button>
              )}
            </>
          )}
        </div>
      </div>
      <p role="alert" className="mt-3 text-before empty:hidden">{problem}</p>

      <ul className="mt-6 divide-y divide-rule rounded-card border border-rule bg-card print:mt-2 print:rounded-none print:border-x-0 print:border-text-dim">
        {ORDER.map((id) => {
          const line = lines[slot(id)];
          return (
            <Row key={id} icon={ICONS[id]} title={SITUATIONS[id].name} note={line?.id && `${number(line.before)} → ${number(line.after)} ${harmed(id)}`}>
              {line ? <Line saved={saved} line={line} sound={sound} name={id} onAgain={again(id)} /> : waiting(id, "announcements")}
            </Row>
          );
        })}
        <Row icon={DoorClosed} title="When to close the gate" below={room && <CrowdTable room={room} />}>
          {room ? (
            <>
              <CloseGate saved={saved} room={room} />
              <Again onClick={again(ROOM)} />
            </>
          ) : (
            waiting(ROOM, "crowds")
          )}
        </Row>
      </ul>
      <p className="mt-4 text-text-dim print:mt-2 print:text-xs">
        These numbers are for the moment you press play within a few seconds. The later it is said, the less it helps.{" "}
        <ButtonLink href={`/places/${saved.id}`} look="text" className="no-print">Compare it yourself</ButtonLink>
      </p>
    </div>
  );
}

const harmed = (situation: string) => (situation === "fire" ? "caught in a crush or still inside" : "caught in a crush");

/** `note` is only for paper. */
function Row({ icon: Icon, title, note, below, children }: { icon: LucideIcon; title: string; note?: string; below?: ReactNode; children: ReactNode }) {
  return (
    <li className="grid gap-x-6 gap-y-4 break-inside-avoid p-5 sm:p-6 md:grid-cols-[11rem_minmax(0,1fr)] print:grid-cols-[7rem_minmax(0,1fr)] print:gap-x-4 print:gap-y-2 print:px-0 print:py-2.5">
      <h3 className="flex items-center gap-3 self-start text-xl leading-tight font-semibold md:flex-col md:items-start print:block print:text-[15px]">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-text text-bone print:hidden"><Icon className="size-5.5" aria-hidden /></span>
        {title}
        {note && <span className="mt-1 hidden text-xs font-normal text-text-dim print:block">{note}</span>}
      </h3>
      <div className="self-center print:self-start">{children}</div>
      {below && <div className="md:col-span-2 print:col-span-2">{below}</div>}
    </li>
  );
}

function Waiting({ progress, mine, of }: { progress: Progress | null; mine: boolean; of: string }) {
  if (!progress || !mine) return <p className="text-text-dim">{progress ? "Waiting for its turn." : "Not worked out yet for this place."}</p>;
  return (
    <div role="status">
      <p className="flex items-center gap-2.5">
        <LoaderCircle className="size-5 animate-spin" /> {progress.tried < progress.of ? `Tried ${progress.tried} of ${progress.of} ${of}` : "Trying the best ones again"}
      </p>
      <div className="mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-paper">
        <div className="h-full rounded-full bg-after transition-[width] duration-300" style={{ width: `${(progress.tried / progress.of) * 100}%` }} />
      </div>
    </div>
  );
}

function Again({ onClick }: { onClick?: () => void }) {
  if (!onClick) return null;
  return (
    <button type="button" onClick={onClick} className="no-print min-h-11 text-text-dim underline underline-offset-4 hover:text-text">
      Work it out again
    </button>
  );
}

function Line({ saved, line, sound, name, onAgain }: { saved: SavedPlace; line: Ready; sound: ReturnType<typeof useSound>; name: string; onAgain?: () => void }) {
  const instruction = instructionOf(line.id);
  if (!line.id)
    return (
      <>
        <p className="text-xl font-medium print:text-[15px]">{line.before <= FINE ? "No announcement needed." : "No announcement helps here."}</p>
        <p className="mt-1 text-text-dim print:mt-0 print:text-xs">
          {line.before <= FINE
            ? "The crowd copes on its own, and none of the announcements tried makes it safer."
            : `${number(line.before)} people get caught in a crush whatever is said. Let fewer people in, or make the way in wider.`}
        </p>
      </>
    );
  const spoken = spokenInAll(instruction, saved.tongues, name);
  const seconds = Math.round(spoken.reduce((s, t) => s + t.seconds, 0));
  const on = sound.playing === name;
  return (
    <div>
      {spoken.length ? (
        <ul className="space-y-3 print:space-y-1">
          {spoken.map(({ code, text }, k) => (
            <li key={code} lang={code.slice(0, 2)}>
              <p className={cn("text-pretty", k ? "text-lg text-text-dim print:text-[12.5px] print:leading-snug print:text-text" : "text-2xl leading-snug font-medium print:text-[17px]")}>{text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-2xl leading-snug font-medium">{meaning(instruction)}</p>
      )}
      <div className="no-print mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {spoken.length > 0 && (
          <Button onClick={() => (on ? sound.stop() : sound.play(name, soundsOf(spoken)).catch(() => {}))}>
            {on ? <Square className="size-4" fill="currentColor" /> : <Volume2 className="size-5" />}
            {on ? "Stop" : spoken.length > 1 ? `Play it in ${spoken.length} languages` : `Play it in ${language(spoken[0].code).name}`}
          </Button>
        )}
        <div className="flex flex-wrap items-center gap-x-5 max-lg:basis-full">
          <p>
            <b className="text-xl font-semibold tabular-nums">{number(line.before)} → {number(line.after)}</b>{" "}
            <span className="text-text-dim">
              {harmed(name)}
              {seconds > 0 && `, ${seconds} s to say`}
            </span>
          </p>
          <Again onClick={onAgain} />
        </div>
      </div>
    </div>
  );
}
