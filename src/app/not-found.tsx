import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">There is nothing at this address</h1>
      <p className="mt-3 text-lg text-text-dim">The link may be old, or a letter may be missing.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/places">See the places</ButtonLink>
        <ButtonLink href="/" look="outline">Front page</ButtonLink>
      </div>
    </div>
  );
}
