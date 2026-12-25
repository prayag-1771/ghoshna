"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Mark } from "./Logo";
import { ButtonLink } from "./ui/Button";

const PAGES = [
  { href: "/places", label: "Places" },
  { href: "/how", label: "How we know" },
];

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="no-print sticky top-0 z-40 border-b border-ink-700 bg-ink-900 text-bone">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-1 px-4 sm:gap-6 sm:px-6">
        <Link href="/" className="flex h-11 items-center gap-2.5 text-xl font-semibold tracking-tight">
          <Mark />
          <span className="max-[430px]:sr-only">Ghoshna</span>
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1">
          {PAGES.map(({ href, label }) => {
            const on = path.startsWith(href) && path !== "/places/new";
            return (
              <Link
                key={href}
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center rounded-full px-3 whitespace-nowrap transition-colors sm:px-4",
                  on ? "text-bone" : "text-bone-dim hover:text-bone",
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <ButtonLink href="/places/new" look="accent" size="sm">
          Add your place
        </ButtonLink>
      </div>
    </header>
  );
}
