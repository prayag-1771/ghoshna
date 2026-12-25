"use client";

import { use } from "react";
import { DeskPage } from "@/components/desk/DeskPage";
import { PlaceFrame } from "@/components/place/PlaceFrame";

export default function Desk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <PlaceFrame id={id}>{(place) => <DeskPage key={place.id} place={place} />}</PlaceFrame>;
}
