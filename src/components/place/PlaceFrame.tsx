"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { usePlace, type SavedPlace } from "@/lib/places";

const TABS = [
  { path: "", label: "Check your words" },
  { path: "/lines", label: "Ready lines" },
  { path: "/desk", label: "On the day" },
  { path: "/edit", label: "Measurements" },
];

/** The name of a place, the four things to do there, and one of them. */
export function PlaceFrame({ id, children }: { id: string; children: (place: SavedPlace) => ReactNode }) {
  const place = usePlace(id);
  const path = usePathname();
  if (place === undefined) return <div className="graph-dark min-h-[80svh]" aria-busy />;
  if (place === null)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold">This place isn&apos;t saved here</h1>
        <p className="mt-3 text-lg text-text-dim">Places stay in the browser they were added in. Open it there, or add it again.</p>
        <ButtonLink href="/places" className="mt-6">See the places</ButtonLink>
      </div>
    );
  return (
    <>
      <div className="no-print border-b border-ink-700 bg-ink-900 text-bone">
        <div className="mx-auto flex max-w-7xl flex-col gap-x-8 px-4 max-lg:pt-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="min-w-0 text-2xl font-semibold lg:truncate">{place.name}</h1>
          <nav aria-label="This place" className="-mx-4 flex shrink-0 gap-1 overflow-x-auto px-4 [scrollbar-width:none] max-lg:mt-1 sm:mx-0 sm:px-0">
            {TABS.map(({ path: to, label }) => {
              const href = `/places/${id}${to}`;
              const on = path === href;
              return (
                <Link
                  key={to}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-13 items-center border-b-2 px-3 whitespace-nowrap transition-colors sm:px-4",
                    on ? "border-amber text-bone" : "border-transparent text-bone-dim hover:text-bone",
                  )}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
      {children(place)}
    </>
  );
}
