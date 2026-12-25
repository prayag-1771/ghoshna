import { cn } from "@/lib/cn";
import { nobody, number } from "@/lib/format";
import { density, type SavedPlace } from "@/lib/places";
import { closeAt, FINE, type Room } from "@/sim/room";

/** Rounded down, because nobody counts a crowd to the last person. */
export const roughly = (people: number) => number(Math.floor(people / 10) * 10);

/** When to stop letting people in: the one thing that helps before anything has happened. */
export function CloseGate({ saved, room }: { saved: SavedPlace; room: Room }) {
  const at = closeAt(room);
  const { inside, waiting } = saved.sizes;
  const caught = Math.max(0, ...[room.rain, room.rumour].flatMap((row) => row.slice(0, at + 1)));
  const lane = (density(saved).lane * room.people[Math.max(0, at)]) / (inside + waiting);
  return (
    <>
      <p className="text-2xl leading-snug font-medium print:text-[17px]">
        {at < 0
          ? `Even ${roughly(room.people[0])} people are too many here.`
          : at === room.people.length - 1
            ? `${roughly(room.people[at])} people still have room here.`
            : `Close the gate at ${roughly(room.people[at])} people.`}
      </p>
      <p className="mt-1 max-w-prose text-text-dim print:mt-0 print:max-w-none print:text-[12.5px] print:text-text">
        {at < 0
          ? "Even then a shower or a rumour gets people caught in a crush if nobody finds the right words. A wider way in helps more than anything you can say."
          : `Up to there, rain or a rumour gets ${nobody(caught)} caught in a crush, even if no one says a word. In the lane that is about ${lane.toFixed(1)} people on every square metre.`}
      </p>
    </>
  );
}

/** The numbers behind it. Rows on a phone, columns on a wider screen and on paper. */
export function CrowdTable({ room }: { room: Room }) {
  const at = closeAt(room);
  const cell = "grid h-8 place-items-center rounded-sm tabular-nums print:h-5";
  const tone = (n: number) => (n <= FINE ? "text-text-dim" : n < 60 ? "bg-amber/35" : "bg-before text-white print:bg-before/25 print:font-semibold print:text-text");
  const row = "grid grid-cols-3 gap-1 sm:grid-cols-1 print:grid-cols-1 print:gap-0";
  return (
    <div role="table" aria-label="People caught in a crush if nobody says anything" className="flex flex-col gap-1 text-[15px] sm:flex-row print:flex-row print:text-xs">
      <div role="row" className={cn(row, "sm:w-34 sm:shrink-0")}>
        {["People here", "Caught in the rain", "In a rumour"].map((label) => (
          <span key={label} role="columnheader" className="flex min-h-8 items-center leading-tight text-text-dim max-sm:justify-center max-sm:text-center print:min-h-5">{label}</span>
        ))}
      </div>
      {room.people.map((people, k) => (
        <div role="row" key={people} className={cn(row, "sm:min-w-0 sm:grow")}>
          <span role="cell" className={cn(cell, k === at ? "bg-after font-semibold text-white print:bg-after/25 print:text-text print:underline" : "font-medium")}>{roughly(people)}</span>
          <span role="cell" className={cn(cell, tone(room.rain[k]))}>{number(room.rain[k])}</span>
          <span role="cell" className={cn(cell, tone(room.rumour[k]))}>{number(room.rumour[k])}</span>
        </div>
      ))}
    </div>
  );
}
