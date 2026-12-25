"use client";

import { use } from "react";
import { CheckPage } from "@/components/check/CheckPage";
import { PlaceFrame } from "@/components/place/PlaceFrame";

export default function Check({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PlaceFrame id={id}>{(place) => <CheckPage key={place.id} place={place} />}</PlaceFrame>;
}
