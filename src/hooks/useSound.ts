"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

  const play = useCallback(async (name: string, files: string[], { times = 1 }: { times?: number } = {}) => {
    const mine = ++turn.current;
    audio.current?.pause();
    setPlaying(name);
    try {
      for (let round = 0; round < times; round++)
        for (const file of files) {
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
