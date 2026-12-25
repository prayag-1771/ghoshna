"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { use } from "react";
import { PlaceForm } from "@/components/place/PlaceForm";
import { PlaceFrame } from "@/components/place/PlaceFrame";
import { deletePlace } from "@/lib/places";

export default function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  return (
    <PlaceFrame id={id}>
      {(place) => (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          {place.example && <p className="mb-5 max-w-2xl text-lg text-text-dim">This is an example. Change what you like, and it is saved as a place of your own.</p>}
          <PlaceForm key={place.id} from={place} />
          {!place.example && (
            <button
              type="button"
              onClick={() => {
                if (!window.confirm(`Delete “${place.name}”? This can't be undone.`)) return;
                deletePlace(place.id);
                router.push("/places");
              }}
              className="mt-8 flex min-h-11 items-center gap-2 text-text-dim underline-offset-4 hover:text-before hover:underline"
            >
              <Trash2 className="size-4.5" /> Delete this place
            </button>
          )}
        </div>
      )}
    </PlaceFrame>
  );
}
