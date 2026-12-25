import type { Metadata } from "next";
import { PlaceForm } from "@/components/place/PlaceForm";

export const metadata: Metadata = { title: "Add your place" };

export default function NewPlace() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <h1 className="text-3xl font-semibold sm:text-4xl">Add your place</h1>
      <p className="mt-2 mb-6 max-w-2xl text-lg text-text-dim">
        Ten minutes with a measuring tape. The drawing follows along, so you can see when a number is wrong.
      </p>
      <PlaceForm />
    </div>
  );
}
