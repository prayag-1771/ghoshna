import Link from "next/link";
import { Mark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="no-print border-t border-ink-700 bg-ink-900 text-bone-dim">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-md">
          <p className="flex items-center gap-2.5 text-lg font-semibold text-bone">
            <Mark className="size-7" /> Ghoshna
          </p>
          <p className="mt-3">
            Built by Prayag. A simulated crowd is not a real one: use this to prepare, together with the police and
            the fire service, and never instead of them.
          </p>
        </div>
        <nav aria-label="Footer" className="flex gap-6">
          <Link href="/places" className="py-2 hover:text-bone">Places</Link>
          <Link href="/how" className="py-2 hover:text-bone">How we know</Link>
          <a href="https://github.com/prayag-1771/ghoshna" className="py-2 hover:text-bone">Code</a>
        </nav>
      </div>
    </footer>
  );
}
