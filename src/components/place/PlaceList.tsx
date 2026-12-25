"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { metres, number } from "@/lib/format";
import { language } from "@/lib/languages";
import { EXAMPLES, useMyPlaces, type SavedPlace } from "@/lib/places";
import { PlacePlan } from "./PlacePlan";

export function PlaceList() {
  const mine = useMyPlaces();
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[...(mine ?? []), ...EXAMPLES].map((place) => (
        <PlaceCard key={place.id} place={place} />
      ))}
      <li>
        <Link
          href="/places/new"
          className="flex h-full min-h-56 flex-col items-center justify-center gap-3 rounded-card border-2 border-dashed border-[#c9c3b4] p-6 text-center transition-colors hover:border-text-dim hover:bg-card"
        >
          <span className="grid size-12 place-items-center rounded-full bg-text text-bone">
            <Plus className="size-5" />
          </span>
          <span className="text-lg font-semibold">Add your place</span>
          <span className="max-w-60 text-text-dim">Nine measurements. They stay in this browser.</span>
        </Link>
      </li>
    </ul>
  );
}

function PlaceCard({ place }: { place: SavedPlace }) {
  const { sizes: s, tongues } = place;
  return (
    <li>
      <Link href={`/places/${place.id}`} className="flex h-full flex-col rounded-card border border-rule bg-card p-5 transition-colors hover:border-text-dim">
        <PlacePlan sizes={s} className="mb-4" />
        <span className="mt-auto flex items-start justify-between gap-3">
          <span className="text-lg leading-snug font-semibold">{place.name}</span>
          {place.example && <span className="mt-0.5 rounded-full border border-rule px-2.5 text-[15px] text-text-dim">Example</span>}
        </span>
        <span className="mt-1.5 text-text-dim">
          {number(s.inside + s.waiting)} people. Way in {metres(s.gate)}, way out {metres(s.exit)}.
        </span>
        <span className="text-text-dim">{tongues.map((t) => language(t.code).name).join(", ")}</span>
      </Link>
    </li>
  );
}
