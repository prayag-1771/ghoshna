"use client";

import { Copy } from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { timeOf, type useNight } from "@/lib/desk";

/** Who asks afterwards what was said and when gets an answer. */
export function Log({ name, night }: { name: string; night: ReturnType<typeof useNight> }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    const text = [`${name}, ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`, ...[...night.log].reverse().map((e) => `${timeOf(e.at)}  ${e.text}`)].join("\n");
    await navigator.clipboard.writeText(text).then(() => setCopied(true), () => {});
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Card title="Tonight">
      {night.log.length === 0 ? (
        <p className="text-text-dim">Everything that is pressed, played or reported shows up here with the time.</p>
      ) : (
        <>
          <ol className="max-h-72 space-y-2 overflow-y-auto">
            {night.log.map((e, k) => (
              <li key={`${e.at}-${k}`} className="grid grid-cols-[3.2rem_1fr] gap-2">
                <time className="text-text-dim tabular-nums">{timeOf(e.at)}</time>
                <span>{e.text}</span>
              </li>
            ))}
          </ol>
          <div className="mt-4 flex gap-5 border-t border-rule pt-2 text-text-dim">
            <button type="button" onClick={copy} className="flex min-h-11 items-center gap-2 underline-offset-4 hover:text-text hover:underline">
              <Copy className="size-4" /> {copied ? "Copied" : "Copy it"}
            </button>
            <button type="button" onClick={() => window.confirm("Clear tonight's list and open all gates?") && night.clear()} className="min-h-11 underline-offset-4 hover:text-text hover:underline">
              Start a new one
            </button>
          </div>
        </>
      )}
    </Card>
  );
}
