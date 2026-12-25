"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SavedPlace } from "@/lib/places";
import { keepReady, READY_AT, slot } from "@/lib/ready";
import { speechOf, total } from "@/lib/words";
import { check, find } from "@/sim/check";
import { instructions } from "@/sim/instructions";
import type { Place } from "@/sim/place";
import { SITUATIONS } from "@/sim/situation";

export interface Progress {
  situation: string;
  tried: number;
  of: number;
}

/** Works out ready lines in the background, one situation after another. */
export function useSearch(saved: SavedPlace, place: Place) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const work = useRef<AbortController | null>(null);

  const stop = useCallback(() => {
    work.current?.abort();
    work.current = null;
    setProgress(null);
  }, []);
  useEffect(() => () => work.current?.abort(), []);

  const search = useCallback(
    async (situations: string[], blocked: string[] = []) => {
      work.current?.abort();
      const mine = (work.current = new AbortController());
      setProblem(null);
      try {
        for (const situation of situations) {
          const scene = { place, situation, blocked, at: READY_AT };
          const of = instructions(place, SITUATIONS[situation]).length;
          let tried = 0;
          setProgress({ situation, tried, of });
          const silence = await check(scene, null, mine.signal);
          const best = await find(
            scene,
            () => setProgress({ situation, tried: ++tried, of }),
            (i) => speechOf(i, saved.tongues, situation),
            mine.signal,
          );
          const [before, after] = [total(silence), total(best.checked)];
          const helps = after < before;
          keepReady(saved, slot(situation, blocked), { id: helps ? best.instruction.id : "", before, after: helps ? after : before, tried: best.tried });
        }
      } catch (error) {
        if ((error as Error).name !== "AbortError") setProblem("The search stopped because of a problem on this page. Please try again.");
      }
      if (work.current === mine) {
        work.current = null;
        setProgress(null);
      }
    },
    [saved, place],
  );
  return { progress, problem, search, stop };
}
