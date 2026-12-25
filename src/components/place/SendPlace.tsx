"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { linkTo, type SavedPlace } from "@/lib/places";

/** Whoever measures the place is often not the one at the microphone. */
export function SendPlace({ place }: { place: SavedPlace }) {
  const [copied, setCopied] = useState(false);
  const send = async () => {
    const url = location.origin + linkTo(place);
    try {
      if (navigator.share) return await navigator.share({ title: place.name, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (error) {
      // Closing the sharing window is an answer too. After anything else the link is shown, to copy it by hand.
      if ((error as Error).name !== "AbortError") window.prompt("Copy this link and send it:", url);
    }
  };
  return (
    <Button look="outline" onClick={send}>
      <Send className="size-4.5" /> {copied ? "Link copied" : "Send to another phone"}
    </Button>
  );
}
