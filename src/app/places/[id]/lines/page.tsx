"use client";

import { use } from "react";
import { LinesPage } from "@/components/lines/LinesPage";
import { PlaceFrame } from "@/components/place/PlaceFrame";

export default function Lines({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PlaceFrame id={id}>{(place) => <LinesPage key={place.id} place={place} />}</PlaceFrame>;
}
