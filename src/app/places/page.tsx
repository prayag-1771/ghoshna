import type { Metadata } from "next";
import { PlaceList } from "@/components/place/PlaceList";

export const metadata: Metadata = { title: "Places" };

export default function Places() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">Places</h1>
      <p className="mt-2 mb-6 max-w-2xl text-lg text-text-dim">
        Open one to try an announcement in it, or add the place you look after.
      </p>
      <PlaceList />
    </div>
  );
}
