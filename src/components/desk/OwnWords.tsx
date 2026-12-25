"use client";

import { LoaderCircle, Mic, Square, Volume2 } from "lucide-react";
import { useRef, useState } from "react";
import { VerdictCard } from "@/components/check/VerdictCard";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useMic } from "@/hooks/useMic";
import { useSound } from "@/hooks/useSound";
import { hear, say, understand } from "@/lib/ask";
import { cn } from "@/lib/cn";
import { LANGUAGES, languageOf } from "@/lib/languages";
import type { SavedPlace } from "@/lib/places";
import { READY_AT } from "@/lib/ready";
import { reason, speechFrom, verdict } from "@/lib/words";
import { check, type Checked } from "@/sim/check";
import type { Place } from "@/sim/place";

interface Answer {
  text: string;
  code: string;
  yours: Checked;
  silence: Checked;
}

/** Something that has no ready line: say it here first, and to the crowd after. */
export function OwnWords({ saved, place, situation, blocked, note }: { saved: SavedPlace; place: Place; situation: string; blocked: string[]; note: (text: string) => void }) {
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const sound = useSound();
  const work = useRef<AbortController | null>(null);

  const go = async (words: string, code: string) => {
    if (!words.trim()) return setProblem("Say or type the announcement first.");
    work.current?.abort();
    const mine = (work.current = new AbortController());
    setProblem(null);
    setAnswer(null);
    setBusy("Trying it on the crowd…");
    try {
      const scene = { place, situation, blocked, at: READY_AT };
      const [taken, silence] = await Promise.all([understand(words.trim(), situation, place, mine.signal), check(scene, null, mine.signal)]);
      const yours = await check(scene, speechFrom(words, code, taken, saved.tongues), mine.signal);
      setAnswer({ text: words.trim(), code, yours, silence });
    } catch (error) {
      if ((error as Error).name === "AbortError") return;
      setProblem((error as Error).message);
    }
    setBusy(null);
  };

  const mic = useMic(async (audio) => {
    setBusy("Writing down what you said…");
    try {
      const heard = await hear(audio);
      setText(heard.text);
      await go(heard.text, LANGUAGES.some((l) => l.code === heard.language) ? heard.language : languageOf(heard.text, saved.tongues).code);
    } catch (error) {
      setProblem((error as Error).message);
      setBusy(null);
    }
  });

  const speak = () => {
    if (sound.playing) return sound.stop();
    note(`Played: “${answer!.text}”`);
    sound.play("own", [() => say(answer!.text, answer!.code)]).catch((e: Error) => setProblem(e.message));
  };
  const what = answer && verdict(answer.yours, answer.silence);

  return (
    <Card title="Say something else" note="It is tried on the simulated crowd first. That takes a few seconds.">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void go(text, languageOf(text, saved.tongues).code);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <label htmlFor="own" className="sr-only">Your announcement</label>
        <textarea
          id="own"
          rows={1}
          maxLength={600}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={mic.state === "on" ? "Listening…" : "Type it, or press the microphone and say it"}
          className="field-sizing-content min-h-14 min-w-0 flex-1 resize-none rounded-lg border border-rule bg-card px-4 py-3.5 text-lg leading-snug outline-none focus:border-text-dim"
        />
        <div className="flex gap-2">
          <Button look="outline" size="lg" className={cn("rounded-lg px-4", mic.state === "on" && "border-before text-before")} aria-label={mic.state === "on" ? "Done" : "Say it"} disabled={!!busy || mic.state === "asking"} onClick={mic.toggle}>
            {mic.state === "on" ? <Square className="size-5" fill="currentColor" /> : <Mic className="size-5.5" />}
          </Button>
          <Button type="submit" size="lg" className="flex-1 rounded-lg" disabled={!!busy || mic.state === "on"}>Try it</Button>
        </div>
      </form>
      <p role="alert" className="mt-3 text-before empty:hidden">{problem ?? mic.problem}</p>
      {busy && <p role="status" className="mt-4 flex items-center gap-2.5 text-text-dim"><LoaderCircle className="size-5 animate-spin" /> {busy}</p>}
      {answer && what && (
        <div className="mt-4 space-y-3">
          <VerdictCard yours={answer.yours} silence={answer.silence} what={what} reasons={reason(answer.yours, place)} fire={situation === "fire"} />
          {what !== "worse" && (
            <Button size="lg" onClick={speak}>
              {sound.playing ? <Square className="size-5" fill="currentColor" /> : <Volume2 className="size-6" />} {sound.playing ? "Stop" : "Play it now"}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
