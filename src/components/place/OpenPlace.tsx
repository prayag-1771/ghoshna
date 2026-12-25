"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { metres, number } from "@/lib/format";
import { language } from "@/lib/languages";
import { fromLink, savePlace, useMyPlaces } from "@/lib/places";
import { PlacePlan } from "./PlacePlan";

const onHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** A place that came as a link. Nothing is saved before somebody presses the button. */
export function OpenPlace() {
  const router = useRouter();
  const mine = useMyPlaces();
  const hash = useSyncExternalStore(onHash, () => location.hash, () => null);
  const place = useMemo(() => hash && fromLink(hash), [hash]);
  const [problem, setProblem] = useState<string | null>(null);

  if (hash === null || !mine) return <div className="min-h-[80svh]" aria-busy />;
  if (!place)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold">This link is not complete</h1>
        <p className="mt-3 text-lg text-text-dim">A part of it got lost on the way. Ask for it to be sent again, and open the whole link.</p>
        <ButtonLink href="/places" className="mt-6">See the places</ButtonLink>
      </div>
    );

  const { sizes: s, tongues } = place;
  const save = () => {
    try {
      savePlace(place);
      router.push(`/places/${place.id}/lines#now`);
    } catch {
      setProblem("This browser refused to save it. Private windows do that. Try a normal one.");
    }
  };
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">{place.name}</h1>
      <p className="mt-2 text-lg text-text-dim">
        This place was sent to you. {number(s.inside + s.waiting)} people, a way in of {metres(s.gate)} and a way out of {metres(s.exit)}. Spoken in{" "}
        {tongues.map((t) => language(t.code).name).join(", ")}.
      </p>
      <div className="mt-6 rounded-card border border-rule bg-card p-3 sm:p-5">
        <PlacePlan sizes={s} measures />
      </div>
      <Button size="lg" className="mt-6 max-sm:w-full" onClick={save}>
        {mine.some((p) => p.id === place.id) ? "Save the changes" : "Save it on this device"}
      </Button>
      <p className="mt-3 text-text-dim">It then works out what to say when something happens. That takes a few minutes, once.</p>
      <p role="alert" className="mt-3 text-before empty:hidden">{problem}</p>
    </div>
  );
}
