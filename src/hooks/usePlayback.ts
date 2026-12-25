"use client";

import { useCallback, useEffect, useState } from "react";

/** A clock for a recorded run. `speed` is how many seconds pass in one. */
export function usePlayback(seconds: number, speed = 5, start = 0) {
  const [time, setTime] = useState(start);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let request = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      setTime((t) => Math.min(seconds, t + dt * speed));
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [playing, seconds, speed]);

  const done = time >= seconds;
  const running = playing && !done;

  const toggle = useCallback(() => {
    if (running) return setPlaying(false);
    if (done) setTime(0);
    setPlaying(true);
  }, [running, done]);
  const seek = useCallback((t: number) => {
    setPlaying(false);
    setTime(t);
  }, []);
  const restart = useCallback((from = 0) => {
    setTime(from);
    setPlaying(true);
  }, []);

  return { time, playing: running, done, toggle, seek, restart };
}
