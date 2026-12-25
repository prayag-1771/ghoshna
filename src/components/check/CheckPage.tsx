"use client";

import { LoaderCircle, Mic, Pause, Play, RotateCcw, Search, Square } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CurveChart, type Line } from "@/components/charts/CurveChart";
import { CrowdStage } from "@/components/CrowdStage";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { useMic } from "@/hooks/useMic";
import { usePlayback } from "@/hooks/usePlayback";
import { hear, understand } from "@/lib/ask";
import { cn } from "@/lib/cn";
import { clock, number, people } from "@/lib/format";
import { LANGUAGES, languageOf } from "@/lib/languages";
import { useGround, type SavedPlace } from "@/lib/places";
import { meaning, reason, speechFrom, spokenIn, total, verdict } from "@/lib/words";
import { check, type Checked } from "@/sim/check";
import { FINE } from "@/sim/room";
import { HAPPENS, LASTS } from "@/sim/run";
import { SITUATIONS } from "@/sim/situation";
import { SayThis } from "./SayThis";
import { SearchShow, type Best } from "./SearchShow";
import { Shares } from "./Shares";
import { Situations } from "./Situations";
import { VerdictCard } from "./VerdictCard";

type View = "silence" | "yours" | "best";
interface Yours {
  text: string;
  code: string;
  checked: Checked;
}

/** Sentences people really say, to try first. */
const EXAMPLES: Record<string, string[]> = {
  rain: ["Everyone leave immediately, the pandal may collapse!", "Please stay calm.", "Everybody come inside quickly, out of the rain."],
  rumour: ["Do not panic.", "Leave the hall immediately!", "It is only a rumour. Everyone inside, please stay where you are."],
  dark: ["Please be patient, the lights will be back soon.", "Everyone go out carefully.", "The lights will be back soon. Lane, please stop where you are."],
  fire: ["Fire! Run!", "Everyone inside, leave now.", "There is a fire at the stage. Everyone in the hall, use the way out on the side."],
  full: ["Please move forward quickly.", "The hall is full, please wait.", "Those near the gate, please walk on past it."],
};

export function CheckPage({ place: saved }: { place: SavedPlace }) {
  const place = useGround(saved);
  const [situation, setSituation] = useState("rain");
  const [at, setAt] = useState(30);
  const [text, setText] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [silence, setSilence] = useState<Checked | null>(null);
  const [yours, setYours] = useState<Yours | null>(null);
  const [best, setBest] = useState<Best | null>(null);
  const [view, setView] = useState<View>("silence");
  const [busy, setBusy] = useState<"hearing" | "understanding" | "trying" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const play = usePlayback(LASTS, 6);
  const { restart, seek } = play;
  const stage = useRef<HTMLDivElement>(null);
  const work = useRef<AbortController | null>(null);

  const scene = useMemo(() => ({ place, situation, at }), [place, situation, at]);
  const written = code ?? languageOf(text, saved.tongues).code;

  // Silence is worked out at once, so there is always something to compare with.
  useEffect(() => {
    const stopped = new AbortController();
    check(scene, null, stopped.signal).then(setSilence, () => {});
    return () => stopped.abort();
  }, [scene]);

  /** Old results belong to the old question. */
  const reset = () => {
    work.current?.abort();
    setSilence(null);
    setYours(null);
    setBest(null);
    setView("silence");
    setBusy(null);
    setProblem(null);
    seek(0);
  };

  const tryIt = useCallback(
    async (words: string, language: string) => {
      const said = words.trim();
      if (!said) return setProblem("Say or type the announcement first.");
      work.current?.abort();
      const mine = (work.current = new AbortController());
      setProblem(null);
      setBusy("understanding");
      try {
        const taken = await understand(said, situation, place, mine.signal);
        setBusy("trying");
        const checked = await check(scene, speechFrom(said, language, taken, saved.tongues), mine.signal);
        if (mine.signal.aborted) return;
        setYours({ text: said, code: language, checked });
        setView("yours");
        restart(Math.max(0, at - 6));
        stage.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setProblem((error as Error).message);
      }
      if (work.current === mine) setBusy(null);
    },
    [situation, place, scene, saved.tongues, at, restart],
  );

  const mic = useMic(async (audio) => {
    setBusy("hearing");
    setProblem(null);
    try {
      const heard = await hear(audio);
      setText(heard.text);
      const known = LANGUAGES.some((l) => l.code === heard.language) ? heard.language : languageOf(heard.text, saved.tongues).code;
      setCode(known);
      await tryIt(heard.text, known);
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(null);
    }
  });

  const current = view === "yours" ? yours?.checked : view === "best" ? best?.checked : silence;
  const speech = current?.speech;
  const second = Math.min(LASTS, Math.floor(play.time));
  const now = current?.shown.now[Math.min(second, (current?.shown.now.length ?? 1) - 1)] ?? 0;
  const crushed = current?.shown.curve[Math.min(second, (current?.shown.curve.length ?? 1) - 1)] ?? 0;
  const talking = !!speech && play.time >= at && play.time <= at + speech.seconds;
  const showing = useMemo(
    () => ({
      recording: current?.shown.recording,
      time: play.time,
      speaking: speech ? ([at, at + speech.seconds] as [number, number]) : null,
      good: view === "best",
      raining: situation === "rain",
      covered: searching && !!silence,
    }),
    [current, play.time, speech, at, view, situation, searching, silence],
  );
  const subtitle = talking
    ? view === "yours"
      ? yours!.text
      : (spokenIn(best!.instruction, saved.tongues[0]?.code ?? "en-IN", situation)?.text ?? meaning(best!.instruction))
    : null;

  const lines: Line[] = [
    ...(yours ? [{ key: "Your words", curve: yours.checked.shown.curve, color: "var(--color-before)" }] : []),
    ...(silence ? [{ key: "Say nothing", curve: silence.shown.curve, color: "#8a8272" }] : []),
    ...(best ? [{ key: "Suggested", curve: best.checked.shown.curve, color: "var(--color-after)" }] : []),
  ];

  return (
    <>
      <section className="graph-dark text-bone">
        <div className="mx-auto max-w-7xl px-4 pt-4 pb-5 sm:px-6">
          <Situations
            value={situation}
            onChange={(id) => {
              reset();
              setSituation(id);
            }}
          />

          <form
            className="mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              void tryIt(text, written);
            }}
          >
            <label htmlFor="words" className="mb-2 block font-medium">What do you want to say?</label>
            <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className={cn("flex min-h-14 items-stretch rounded-lg border bg-ink-950/70 focus-within:border-bone-dim", mic.state === "on" ? "border-before-lit" : "border-ink-600")}>
                <textarea
                  id="words"
                  rows={1}
                  value={mic.state === "on" ? "" : text}
                  placeholder={mic.state === "on" ? "Listening… press the button when you are done" : busy === "hearing" ? "Writing down what you said…" : "Type it, or press the microphone and say it, in any Indian language"}
                  maxLength={600}
                  onChange={(e) => {
                    setText(e.target.value);
                    setCode(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void tryIt(text, written);
                    }
                  }}
                  className="field-sizing-content min-w-0 flex-1 resize-none bg-transparent px-4 py-3.5 text-lg leading-snug outline-none placeholder:text-bone-dim/80"
                />
                <button
                  type="button"
                  onClick={mic.toggle}
                  disabled={mic.state === "asking" || busy === "hearing"}
                  aria-label={mic.state === "on" ? "Stop and try it" : "Say it"}
                  className={cn(
                    "relative m-1.5 grid w-13 shrink-0 place-items-center overflow-hidden rounded-md transition-colors",
                    mic.state === "on" ? "bg-before-lit text-ink-950" : "bg-ink-700 hover:bg-ink-600",
                  )}
                >
                  {mic.state === "on" && <span aria-hidden className="absolute inset-x-0 bottom-0 bg-white/45" style={{ height: `${mic.level * 100}%` }} />}
                  {mic.state === "on" ? <Square className="relative size-5" fill="currentColor" /> : <Mic className="relative size-5.5" />}
                </button>
              </div>
              <Button type="submit" look="accent" size="lg" disabled={busy !== null || mic.state === "on"} className="min-w-44 rounded-lg">
                {busy && <LoaderCircle className="size-5 animate-spin" />}
                {busy === "understanding" ? "Understanding…" : busy === "trying" ? "Trying it…" : busy === "hearing" ? "Listening…" : "Try it"}
              </Button>
            </div>
            <p role="alert" className="mt-2 text-before-lit empty:hidden">{problem ?? mic.problem}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="flex min-w-0 flex-wrap gap-2">
                {EXAMPLES[situation].map((example) => (
                  <button
                    key={example}
                    type="button"
                    disabled={busy !== null}
                    onClick={() => {
                      setText(example);
                      setCode(null);
                      void tryIt(example, languageOf(example, saved.tongues).code);
                    }}
                    className="min-h-10 rounded-full border border-ink-600 px-3.5 py-1.5 text-left text-[15px] leading-tight text-bone-dim transition-colors hover:border-bone-dim hover:text-bone disabled:opacity-50"
                  >
                    {example}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[15px] text-bone-dim md:ml-auto">
                <label className="flex items-center gap-2">
                  In
                  <select value={written} onChange={(e) => setCode(e.target.value)} className="h-10 rounded-md border border-ink-600 bg-ink-950 px-2 text-base text-bone">
                    {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  Said
                  <select
                    value={at}
                    onChange={(e) => {
                      reset();
                      setAt(Number(e.target.value));
                    }}
                    className="h-10 rounded-md border border-ink-600 bg-ink-950 px-2 text-base text-bone"
                  >
                    {[10, 30, 60].map((s) => <option key={s} value={s}>{s - HAPPENS} s after it happens</option>)}
                  </select>
                </label>
              </div>
            </div>
          </form>

          <div ref={stage} className="mt-4 scroll-mt-20 scroll-mb-4">
          <div className="relative">
            <div className="z-10 mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:absolute sm:inset-x-4 sm:top-4 sm:mb-0">
              <Segmented
                dark
                label="What the crowd hears"
                value={view}
                onChange={(next) => {
                  setView(next);
                  restart(Math.max(0, at - 6));
                }}
                options={[
                  { value: "silence" as View, label: "Say nothing", dot: "#8a8272" },
                  ...(yours ? [{ value: "yours" as View, label: "Your words", dot: "#e8693a" }] : []),
                  ...(best ? [{ value: "best" as View, label: "Suggested", dot: "#3dae96" }] : []),
                ]}
              />
              <Legend />
            </div>
            <CrowdStage
              place={place}
              showing={showing}
              label={`${place.name} from above, ${SITUATIONS[situation].name.toLowerCase()}. ${crushed} people caught in a crush after ${clock(play.time)}.`}
              orbit
              insetTop={58}
              insetBottom={20}
              className="h-[380px] rounded-card border border-ink-700 bg-ink-950/40 sm:h-[460px] lg:h-[max(360px,min(100svh-27.5rem,620px))]"
            />
            {!current && (
              <p className="pointer-events-none absolute inset-x-0 bottom-5 text-center text-bone-dim">
                <LoaderCircle className="mr-2 inline size-4.5 animate-spin" />
                Working out what {number(saved.sizes.inside + saved.sizes.waiting)} people do…
              </p>
            )}
            {subtitle && (
              <p lang={view === "yours" ? yours!.code.slice(0, 2) : undefined} className="pointer-events-none absolute inset-x-4 bottom-4 mx-auto w-fit max-w-2xl rounded-lg bg-ink-950/90 px-4 py-2 text-center text-lg leading-snug text-balance">
                {subtitle}
              </p>
            )}
          </div>

          <div className="mt-3 grid items-center gap-x-8 gap-y-3 md:grid-cols-[auto_1fr_auto]">
            <button
              type="button"
              onClick={play.toggle}
              disabled={!current}
              className="flex h-13 w-fit items-center gap-2.5 rounded-full bg-bone pr-6 pl-5 text-lg font-medium whitespace-nowrap text-ink-950 transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {play.playing ? <Pause className="size-5" fill="currentColor" /> : play.done ? <RotateCcw className="size-5" /> : <Play className="size-5" fill="currentColor" />}
              {play.playing ? "Pause" : play.done ? "Play it again" : "Play it"}
            </button>
            <Timeline time={play.time} at={at} spoken={speech?.seconds} what={SITUATIONS[situation].name} onSeek={seek} />
            <dl className="flex justify-between gap-6 tabular-nums">
              <Reading label="Time" value={clock(play.time)} />
              <Reading label="Too tight right now" value={number(now)} hot={now > 20} />
              <Reading label="Caught in a crush" value={number(crushed)} hot={crushed > 3} />
            </dl>
          </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 sm:py-8">
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="space-y-4">
            {yours && silence ? (
              <VerdictCard yours={yours.checked} silence={silence} what={verdict(yours.checked, silence)} reasons={reason(yours.checked, place)} fire={situation === "fire"} />
            ) : (
              <Card title={silence ? `If nobody says anything, ${people(total(silence))} ${total(silence) === 1 ? "gets" : "get"} caught in a crush` : "Working it out…"}>
                <p className="text-text-dim">
                  {silence && total(silence) <= FINE
                    ? "This place copes on its own. Try your announcement anyway, because the wrong one can still do harm."
                    : "Try your announcement above, or let the search look for one that works here."}
                </p>
              </Card>
            )}
            {best && best.instruction.parts.length > 0 ? (
              <Card title="Say this instead" action={<Button look="outline" size="sm" onClick={() => setSearching(true)}>Search again</Button>}>
                <SayThis key={best.instruction.id} instruction={best.instruction} tongues={saved.tongues} situation={situation} />
              </Card>
            ) : (
              <Card title="Find words that work here">
                <p className="mb-4 text-text-dim">It tries every sensible instruction for the lane, the way in and the hall on this crowd, and keeps the one that holds up best.</p>
                <Button onClick={() => setSearching(true)}>
                  {searching && !silence ? <LoaderCircle className="size-4.5 animate-spin" /> : <Search className="size-4.5" />} Search
                </Button>
              </Card>
            )}
          </div>
          <Card title="People caught in a crush, second by second" note="More than seven people per square metre around them, for half a minute or longer.">
            <CurveChart lines={lines} at={at} time={play.time} />
          </Card>
        </div>
        {yours?.checked.speech && (
          <Card title="What each part of the crowd takes from your words" note="Worked out by Sarvam from the sentence itself. When a sentence is unclear, the crowd splits.">
            <Shares place={place} speech={yours.checked.speech} />
          </Card>
        )}
      </div>

      {searching && silence && (
        <SearchShow
          scene={scene}
          tongues={saved.tongues}
          silence={silence}
          onDone={setBest}
          onClose={() => {
            setSearching(false);
            if (best) {
              setView("best");
              restart(Math.max(0, at - 6));
            }
          }}
        />
      )}
    </>
  );
}

function Legend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[15px] text-bone-dim sm:rounded-full sm:bg-ink-950/70 sm:px-4 sm:py-1.5">
      {[["#5fa8e6", "Doing what was said"], ["#f0a13a", "Tight"], ["#ff4a28", "Too tight to move"]].map(([colour, label]) => (
        <li key={label} className="flex items-center gap-2">
          <span className="size-2.5 rounded-full" style={{ background: colour }} /> {label}
        </li>
      ))}
    </ul>
  );
}

function Timeline({ time, at, spoken = 0, what, onSeek }: { time: number; at: number; spoken?: number; what: string; onSeek: (t: number) => void }) {
  const left = (t: number) => `${(t / LASTS) * 100}%`;
  return (
    <div className="relative pt-6">
      <span className="absolute top-0 left-0 text-[15px] whitespace-nowrap text-bone-dim">{what}</span>
      <span className="absolute top-0 text-[15px] whitespace-nowrap text-bone-dim" style={{ left: `max(${left(at)}, 8.5rem)` }}>{spoken ? "Announcement" : ""}</span>
      {spoken > 0 && <span aria-hidden className="absolute top-[33px] h-2 rounded-full bg-amber/50" style={{ left: left(at), width: left(Math.min(spoken, LASTS - at)) }} />}
      <input
        type="range"
        className="range relative"
        aria-label="Time"
        aria-valuetext={clock(time)}
        min={0}
        max={LASTS}
        step={0.5}
        value={time}
        onChange={(e) => onSeek(Number(e.target.value))}
        style={{ "--fill": left(time), "--range-fill": "var(--color-bone-dim)", "--range-track": "rgb(68 63 52 / 0.75)" } as CSSProperties}
      />
    </div>
  );
}

function Reading({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className="flex min-w-18 flex-col-reverse">
      <dt className="mt-1 text-[15px] leading-tight text-bone-dim">{label}</dt>
      <dd className={cn("text-3xl leading-none font-semibold transition-colors", hot && "text-[#ff7a55]")}>{value}</dd>
    </div>
  );
}
