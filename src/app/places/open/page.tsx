import type { Metadata } from "next";
import { OpenPlace } from "@/components/place/OpenPlace";

export const metadata: Metadata = { title: "A place for you" };

export default function Open() {
  return <OpenPlace />;
}
