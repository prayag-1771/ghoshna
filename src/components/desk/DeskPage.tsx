"use client";

import { ArrowLeft, Check, LoaderCircle, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ICONS, ORDER } from "@/components/check/Situations";
import { Kept } from "@/components/place/Kept";
import { Button } from "@/components/ui/Button";
import { useSearch } from "@/hooks/useSearch";
import { useSound } from "@/hooks/useSound";
import { cn } from "@/lib/cn";
import { useNight } from "@/lib/desk";
import { clock, number } from "@/lib/format";
import { language } from "@/lib/languages";
import { useGround, type SavedPlace } from "@/lib/places";
import { instructionOf, slot, useReady } from "@/lib/ready";
import { meaning, soundsOf, spokenInAll } from "@/lib/words";
import { FINE } from "@/sim/room";
import { SITUATIONS } from "@/sim/situation";
import { Gates } from "./Gates";
import { Log } from "./Log";
import { OwnWords } from "./OwnWords";

/** For the person at the microphone: as few and as large buttons as possible. */
export function DeskPage({ place: saved }: { place: SavedPlace }) {
  const place = useGround(saved);
  const night = useNight(saved.id);
  const [now, setNow] = useState<{ situation: string; since: number } | null>(null);
  const blocked = place.gates.filter((g) => night.gates[g.id] === "blocked").map((g) => g.id);

  // A blocked way changes every announcement. They are worked out while it is still quiet, so that they are there when they are needed.
  const { lines } = useReady(saved);
  const { progress, search, stop } = useSearch(saved, place);
  const missing = blocked.length ? ORDER.filter((id) => !lines[slot(id, blocked)]) : [];
  useEffect(() => {
    if (now || !missing.length) return;
    void search(missing, blocked);
    return stop;
    // It goes through all that is missing by itself, and starts again only when something else is blocked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [now, blocked.join()]);

  return (
    <div className="mx-auto grid max-w-7xl items-start gap-4 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="space-y-4">
        {now ? (
          <Happening
            key={now.situation + now.since}
            saved={saved}
            situation={now.situation}
            since={now.since}
            blocked={blocked}
            note={night.note}
            onOver={() => {
              night.note(`${SITUATIONS[now.situation].name}: over`);
              setNow(null);
            }}
          />
        ) : (
          <section>
            <h2 className="text-3xl font-semibold">What is happening?</h2>
            <p className="mt-1 text-lg text-text-dim">Press it the moment you know. The announcement comes up at once, ready to play.</p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {ORDER.map((id) => {
                const Icon = ICONS[id];
                return (
                  <li key={id} className="sm:first:col-span-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNow({ situation: id, since: Date.now() });
                        night.note(`${SITUATIONS[id].name}`);
                      }}
                      className="flex min-h-24 w-full items-center gap-5 rounded-card bg-ink-900 px-6 text-left text-2xl font-semibold text-bone transition-[background-color,transform] hover:bg-ink-700 active:scale-[0.99] sm:min-h-28"
                    >
                      <Icon className="size-9 shrink-0 text-amber" aria-hidden /> {SITUATIONS[id].name}
                    </button>
                  </li>
                );
              })}
            </ul>
            <Kept place={saved} className="mt-4" />
          </section>
        )}
        <OwnWords saved={saved} place={place} situation={now?.situation ?? "full"} blocked={blocked} note={night.note} />
      </div>
      <div className="space-y-4 lg:sticky lg:top-22">
        <Gates saved={saved} place={place} night={night} ahead={progress && `${ORDER.length - missing.length} of ${ORDER.length} are ready.`} />
        <Log name={saved.name} night={night} />
      </div>
    </div>
  );
}

/** More people than this still in danger, with the best words found: the page asks for more than words. */
const ENOUGH = 20;

type Truth = "checking" | "false" | "true";

function Happening({
  saved,
  situation,
  since,
  blocked,
  note,
  onOver,
}: {
  saved: SavedPlace;
  situation: string;
  since: number;
  blocked: string[];
  note: (text: string) => void;
  onOver: () => void;
}) {
  const place = useGround(saved);
  const { lines } = useReady(saved);
  const { progress, search } = useSearch(saved, place);
  const sound = useSound();
  const [rounds, setRounds] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [truth, setTruth] = useState<Truth>("checking");
  const [seconds, setSeconds] = useState(0);
  const Icon = ICONS[situation];

  useEffect(() => {
    const timer = setInterval(() => setSeconds((Date.now() - since) / 1000), 500);
    return () => clearInterval(timer);
  }, [since]);

  // If the rumour turns out to be true, everybody has to get out, as in a fire.
  const real = situation === "rumour" && truth === "true" ? "fire" : situation;
  const where = slot(real, blocked);
  const exact = lines[where];
  const line = exact ?? lines[slot(real)];

  // A blocked gate changes what works, so it is worked out again right away.
  const wanted = !exact && !progress ? where : null;
  useEffect(() => {
    if (wanted) void search([real], blocked);
    // `wanted` already stands for the situation and the gates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);

  const opener = situation !== "rumour" ? undefined : truth === "false" ? "rumour.pandal" : truth === "true" ? "" : "rumour.checking";
  const instruction = line?.id ? instructionOf(line.id) : null;
  const spoken = instruction ? spokenInAll(instruction, saved.tongues, real, opener) : [];
  const playing = sound.playing === "line";

  const play = () => {
    if (playing) return sound.stop();
    setProblem(null);
    note(`Played: ${meaning(instruction!)}`);
    sound.play("line", soundsOf(spoken), { times: 20, onRound: setRounds }).catch((e: Error) => setProblem(e.message));
  };

  // The button that opened this can be far down a phone's screen, and the thing to press next is at the top.
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    card.current?.focus({ preventScroll: true });
    card.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <section ref={card} tabIndex={-1} aria-label={SITUATIONS[situation].name} className="scroll-mt-20 rounded-card bg-ink-900 p-5 text-bone outline-none sm:p-7">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="grid size-13 place-items-center rounded-lg bg-amber text-ink-950"><Icon className="size-7" aria-hidden /></span>
        <h2 className="text-3xl font-semibold">{SITUATIONS[situation].name}</h2>
        <p className="text-xl text-bone-dim tabular-nums">since {clock(seconds)}</p>
        <Button look="ghost" className="ml-auto" onClick={onOver}>
          <ArrowLeft className="size-4.5" /> It is over
        </Button>
      </header>

      {situation === "rumour" && (
        <fieldset className="mt-5">
          <legend className="mb-2 text-lg">Has somebody gone and looked?</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {([["checking", "Not yet"], ["false", "Yes, everything is safe"], ["true", "Yes, and it is true"]] as [Truth, string][]).map(([id, label]) => (
              <label
                key={id}
                className={cn(
                  "flex min-h-13 cursor-pointer items-center gap-3 rounded-lg border px-4 text-lg leading-tight has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-before-lit",
                  truth === id ? "border-bone bg-bone font-medium text-ink-950" : "border-ink-600 hover:border-bone-dim",
                )}
              >
                <input type="radio" name="truth" className="sr-only" checked={truth === id} onChange={() => { sound.stop(); setTruth(id); }} />
                {truth === id && <Check className="size-5 shrink-0" />} {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {line && !line.id && (
        <p className="mt-6 text-2xl leading-snug">
          {line.before <= FINE ? "Say nothing. The crowd copes on its own, and none of the announcements tried makes it safer." : "None of the announcements tried helps here. Stop letting people in, and send volunteers to the gate."}
        </p>
      )}
      {instruction && (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {spoken.length > 0 && (
              <Button look="accent" size="lg" onClick={play} className="h-18 px-9 text-2xl max-sm:w-full">
                {playing ? <Square className="size-6" fill="currentColor" /> : <Volume2 className="size-7" />}
                {playing ? "Stop" : "Play it now"}
              </Button>
            )}
            <p className="max-w-xs text-bone-dim">
              {playing
                ? `Playing for the ${ordinal(rounds)} time. It goes on until you stop it.`
                : spoken.length
                  ? `In ${spoken.map((s) => language(s.code).name).join(", ")}. Or read it out yourself.`
                  : "Read this out in your own language."}
            </p>
          </div>
          <p role="alert" className="mt-3 text-before-lit empty:hidden">{problem}</p>
          {line.after > ENOUGH && (
            <p className="mt-5 rounded-lg bg-before px-4 py-3 text-lg leading-snug text-white">
              Words alone are not enough here. Stop letting people in, {blocked.length ? "clear the blocked way" : "open every way out"}, and call the police and the fire service.
            </p>
          )}
          <div className="mt-6 space-y-4">
            {spoken.length ? (
              spoken.map(({ code, text }, k) => (
                <p key={code} lang={code.slice(0, 2)} className={cn("text-pretty", k ? "text-xl text-bone-dim" : "text-3xl leading-snug font-medium sm:text-4xl sm:leading-snug")}>{text}</p>
              ))
            ) : (
              <p className="text-3xl leading-snug font-medium">{meaning(instruction)}</p>
            )}
          </div>
          <p className="mt-5 border-t border-ink-700 pt-4 text-bone-dim">
            {number(line.before)} → {number(line.after)} people {real === "fire" ? "caught in a crush or still inside" : "caught in a crush"}, tried on your crowd
            {exact && blocked.length ? ` with the ${blocked.map((b) => place.gates.find((g) => g.id === b)!.name.toLowerCase()).join(" and the ")} blocked` : ""}.
          </p>
        </>
      )}
      {progress && (
        <p role="status" className="mt-4 flex items-center gap-2.5 rounded-lg bg-ink-700/60 px-4 py-3">
          <LoaderCircle className="size-5 shrink-0 animate-spin" />
          {blocked.length ? "A way is blocked, so this is being worked out again" : "Working this out for your place"}: {progress.tried} of {progress.of} announcements tried.
        </p>
      )}
    </section>
  );
}

const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
