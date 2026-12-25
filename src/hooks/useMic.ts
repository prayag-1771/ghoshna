"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];
const LONGEST = 28; // seconds

/** Records from the microphone until it is told to stop. */
export function useMic(onDone: (audio: Blob) => void) {
  const [state, setState] = useState<"off" | "asking" | "on">("off");
  const [problem, setProblem] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const stop = useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    setProblem(null);
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") return setProblem("This browser can't record. Please type the words.");
    setState("asking");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setState("off");
      return setProblem("The microphone is switched off for this page. Allow it in the browser, or type the words.");
    }
    const type = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const machine = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32_000 } : undefined);
    const parts: Blob[] = [];
    // A moving bar shows that it hears something.
    const context = new AudioContext();
    const meter = context.createAnalyser();
    meter.fftSize = 512;
    context.createMediaStreamSource(stream).connect(meter);
    const wave = new Uint8Array(meter.fftSize);
    let request = 0;
    const listen = () => {
      meter.getByteTimeDomainData(wave);
      setLevel(Math.min(1, wave.reduce((most, v) => Math.max(most, Math.abs(v - 128)), 0) / 70));
      request = requestAnimationFrame(listen);
    };
    request = requestAnimationFrame(listen);
    const timer = setTimeout(stop, LONGEST * 1000);
    machine.ondataavailable = (e) => parts.push(e.data);
    machine.onstop = () => {
      clearTimeout(timer);
      cancelAnimationFrame(request);
      void context.close();
      stream.getTracks().forEach((t) => t.stop());
      setState("off");
      setLevel(0);
      done.current(new Blob(parts, { type: machine.mimeType }));
    };
    recorder.current = machine;
    machine.start(250);
    setState("on");
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { state, level, problem, start, stop, toggle: state === "on" ? stop : start };
}
