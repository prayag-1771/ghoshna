"use client";

import { PlacePlan } from "@/components/place/PlacePlan";
import { EXAMPLES } from "@/lib/places";

export const Measure = () => <PlacePlan sizes={EXAMPLES[0].sizes} measures />;
