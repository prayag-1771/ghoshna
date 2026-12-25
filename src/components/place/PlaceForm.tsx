"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { NumberField, SelectField, TextField } from "@/components/ui/Fields";
import { cn } from "@/lib/cn";
import { number } from "@/lib/format";
import { language, LANGUAGES } from "@/lib/languages";
import { density, savePlace, type SavedPlace, type Tongue } from "@/lib/places";
import { PANDAL, type PandalSizes } from "@/sim/place";
import { PlacePlan } from "./PlacePlan";

type Size = keyof PandalSizes;

/** What somebody with a measuring tape and a notebook can find out in ten minutes. */
const FIELDS: Record<Size, { label: string; min: number; max: number; step: number; unit: string; help?: string }> = {
  lane: { label: "Width of the lane", min: 2.5, max: 14, step: 0.5, unit: "m" },
  gate: { label: "Width of the way in", min: 1.2, max: 8, step: 0.2, unit: "m", help: "At its narrowest spot" },
  passage: { label: "Length of the way in", min: 2, max: 25, step: 1, unit: "m", help: "From the gate to the hall" },
  hallWidth: { label: "Width of the hall", min: 8, max: 40, step: 1, unit: "m" },
  hallDepth: { label: "Depth of the hall", min: 6, max: 30, step: 1, unit: "m" },
  exit: { label: "Width of the way out", min: 0.9, max: 8, step: 0.1, unit: "m", help: "At its narrowest spot" },
  inside: { label: "Inside the hall", min: 20, max: 900, step: 20, unit: "people" },
  waiting: { label: "Waiting in the lane", min: 0, max: 1200, step: 20, unit: "people" },
  perMinute: { label: "New people every minute", min: 0, max: 240, step: 10, unit: "people" },
};

const SHARES = [
  { value: "0.9", label: "Almost everyone" },
  { value: "0.75", label: "Most people" },
  { value: "0.5", label: "About half" },
  { value: "0.3", label: "Some" },
  { value: "0.1", label: "A few" },
];
const nearest = (share: number) => SHARES.reduce((a, b) => (Math.abs(+b.value - share) < Math.abs(+a.value - share) ? b : a)).value;

export function PlaceForm({ from }: { from?: SavedPlace }) {
  const router = useRouter();
  const [name, setName] = useState(from?.name ?? "");
  const [sizes, setSizes] = useState<PandalSizes>(from?.sizes ?? PANDAL);
  const [tongues, setTongues] = useState<Tongue[]>(from?.tongues ?? [{ code: "hi-IN", share: 0.9 }, { code: "en-IN", share: 0.3 }]);
  const [active, setActive] = useState<Size | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const bad = (Object.keys(FIELDS) as Size[]).filter((k) => !(sizes[k] >= FIELDS[k].min && sizes[k] <= FIELDS[k].max));
  // The drawing keeps the last sizes that made sense while somebody is typing.
  const drawn = Object.fromEntries(
    (Object.keys(FIELDS) as Size[]).map((k) => [k, bad.includes(k) ? (from?.sizes ?? PANDAL)[k] : sizes[k]]),
  ) as unknown as PandalSizes;
  const crowded = density({ sizes: drawn });

  const field = (id: Size) => (
    <NumberField
      key={id}
      {...FIELDS[id]}
      value={sizes[id]}
      onChange={(value) => setSizes((s) => ({ ...s, [id]: value }))}
      onActive={(on) => setActive((now) => (on ? id : now === id ? null : now))}
    />
  );
  const change = (k: number, next: Partial<Tongue>) => setTongues((all) => all.map((t, i) => (i === k ? { ...t, ...next } : t)));
  const unused = LANGUAGES.filter((l) => !tongues.some((t) => t.code === l.code));

  const save = () => {
    if (!name.trim()) return setProblem("Give the place a name first.");
    if (bad.length) return setProblem(`Check this first: ${bad.map((k) => FIELDS[k].label.toLowerCase()).join(", ")}.`);
    if (!tongues.length) return setProblem("Add at least one language that people there understand.");
    try {
      const saved = savePlace({ id: from?.example ? undefined : from?.id, name: name.trim(), sizes, tongues });
      router.push(`/places/${saved.id}`);
    } catch {
      setProblem("This browser refused to save it. Private windows do that. Try a normal one.");
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="grid items-start gap-4 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-6"
    >
      <div className="space-y-4">
        <Card>
          <TextField label="What do you call this place?" value={name} onChange={setName} placeholder="Shibtala Sarbojanin, north gate" />
        </Card>
        <Card title="The way in" note="Measure the narrowest spots. They decide more than anything else.">
          <div className="grid gap-4 sm:grid-cols-3">{(["lane", "gate", "passage"] as Size[]).map(field)}</div>
        </Card>
        <Card title="The hall and the way out">
          <div className="grid gap-4 sm:grid-cols-3">{(["hallWidth", "hallDepth", "exit"] as Size[]).map(field)}</div>
        </Card>
        <Card title="The busiest hour" note="A guess is fine. Count one square metre and multiply if you have to.">
          <div className="grid gap-4 sm:grid-cols-3">{(["inside", "waiting", "perMinute"] as Size[]).map(field)}</div>
        </Card>
        <Card title="Languages people understand" note="In the order you want to speak them. The first one is heard first.">
          <ul className="space-y-3">
            {tongues.map((t, k) => (
              <li key={t.code} className="flex items-end gap-2">
                <p className="w-28 shrink-0 pb-3 font-medium sm:w-40">
                  {language(t.code).name}
                  {t.code !== "en-IN" && <span className="block text-[15px] font-normal text-text-dim sm:ml-2 sm:inline">{language(t.code).own}</span>}
                </p>
                <SelectField
                  hidden
                  className="min-w-0 flex-1"
                  label={`How many understand ${language(t.code).name}`}
                  value={nearest(t.share)}
                  onChange={(v) => change(k, { share: Number(v) })}
                  options={SHARES}
                />
                <button
                  type="button"
                  aria-label={`Remove ${language(t.code).name}`}
                  onClick={() => setTongues((all) => all.filter((_, i) => i !== k))}
                  className="grid size-12 shrink-0 place-items-center rounded-lg text-text-dim hover:bg-paper hover:text-text"
                >
                  <X className="size-4.5" />
                </button>
              </li>
            ))}
          </ul>
          {unused.length > 0 && tongues.length < 4 && (
            <SelectField
              className="mt-4 max-w-xs"
              label="Add a language"
              value=""
              onChange={(code) => code && setTongues((all) => [...all, { code, share: 0.5 }])}
              options={[{ value: "", label: "Choose…" }, ...unused.map((l) => ({ value: l.code, label: l.code === "en-IN" ? l.name : `${l.name}, ${l.own}` }))]}
            />
          )}
        </Card>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 max-lg:hidden">
          <Button type="submit" size="lg">{from && !from.example ? "Save the changes" : "Save this place"}</Button>
          <p role="alert" className="text-before empty:hidden">{problem}</p>
        </div>
      </div>

      <div className="max-lg:order-first lg:sticky lg:top-22">
        <div className="rounded-card border border-rule bg-card p-3 sm:p-5">
          <PlacePlan sizes={drawn} measures active={active} />
          <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-rule pt-4">
            <Crowded label="In the hall" value={crowded.hall} />
            <Crowded label="In the lane" value={crowded.lane} />
          </dl>
        </div>
        <p className="mt-3 px-1 text-[15px] text-text-dim max-lg:hidden">
          To scale. {number(drawn.inside + drawn.waiting)} people, and every dot stands for five of them.
        </p>
      </div>
      <div className="lg:hidden">
        <Button type="submit" size="lg" className="w-full">{from && !from.example ? "Save the changes" : "Save this place"}</Button>
        <p role="alert" className="mt-3 text-before empty:hidden">{problem}</p>
      </div>
    </form>
  );
}

/** Fruin's levels, in words. Above five, people can no longer choose where they go. */
function Crowded({ label, value }: { label: string; value: number }) {
  const [word, colour] =
    value < 2 ? ["Room to walk", "bg-after"] : value < 3.5 ? ["Crowded", "bg-amber"] : value < 5 ? ["Very tight", "bg-before-lit"] : ["Dangerous before anything happens", "bg-[#d3210a]"];
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-[15px] text-text-dim">{label}</dt>
      <dd>
        <span className="text-2xl font-semibold tabular-nums">{value.toFixed(1)}</span>
        <span className="text-text-dim"> per m²</span>
        <span className="mt-0.5 flex items-start gap-2 text-[15px]">
          <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", colour)} /> {word}
        </span>
      </dd>
    </div>
  );
}
