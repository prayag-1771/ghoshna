"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** A recording, or something that makes one. */
export type Sound = string | (() => Promise<string>);

/** Plays recordings one after another. `playing` is the name given to the set that is on. */
export function useSound() {
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current++;
    audio.current?.pause();
    setPlaying(null);
  }, []);

  const play = useCallback(async (name: string, sounds: Sound[], { times = 1, onRound }: { times?: number; onRound?: (round: number) => void } = {}) => {
    const mine = ++turn.current;
    audio.current?.pause();
    setPlaying(name);
    try {
      for (let round = 0; round < times; round++) {
        onRound?.(round + 1);
        for (const one of sounds) {
          const file = typeof one === "string" ? one : await one();
          if (turn.current !== mine) return;
          const sound = new Audio(file);
          audio.current = sound;
          await new Promise<void>((done, failed) => {
            sound.onended = () => done();
            sound.onpause = () => done();
            sound.onerror = () => failed(new Error("This recording could not be played."));
            sound.play().catch(failed);
          });
          await new Promise((r) => setTimeout(r, 450));
        }
        if (turn.current !== mine) return;
      }
    } finally {
      if (turn.current === mine) setPlaying(null);
    }
  }, []);

  useEffect(() => () => {
    turn.current++;
    audio.current?.pause();
  }, []);
  return { playing, play, stop };
}
