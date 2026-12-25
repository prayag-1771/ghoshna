/** Shares simulations out over the processor cores. */
import type { Outcome } from "./run.ts";
import type { Answer, Job } from "./worker.ts";

interface Waiting {
  id: number;
  job: Job;
  first: boolean;
  signal?: AbortSignal;
  done: (outcome: Outcome) => void;
  failed: (error: Error) => void;
  worker?: Worker;
}

export class Pool {
  private free: Worker[] = [];
  private all: Worker[] = [];
  private queue: Waiting[] = [];
  private busy = new Map<number, Waiting>();
  private next = 1;
  readonly size: number;

  constructor(size = Math.min(6, Math.max(1, (globalThis.navigator?.hardwareConcurrency ?? 4) - 2))) {
    this.size = size;
  }

  private start() {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<Answer>) => {
      const waiting = this.busy.get(data.id);
      this.busy.delete(data.id);
      this.free.push(worker);
      if (waiting) {
        if ("error" in data) waiting.failed(new Error(data.error));
        else waiting.done(data.outcome);
      }
      this.feed();
    };
    // The file could not be loaded, or this browser can't run it. Without this, whoever asked would wait for ever.
    worker.onerror = () => {
      this.all = this.all.filter((w) => w !== worker);
      for (const [id, waiting] of this.busy) {
        if (waiting.worker !== worker) continue;
        this.busy.delete(id);
        waiting.failed(new Error("The simulation could not start."));
      }
      this.feed();
    };
    this.all.push(worker);
    return worker;
  }

  private feed() {
    while (this.queue.length && (this.free.length || this.all.length < this.size)) {
      const waiting = this.queue.shift()!;
      if (waiting.signal?.aborted) {
        waiting.failed(new DOMException("Stopped", "AbortError"));
        continue;
      }
      const worker = this.free.pop() ?? this.start();
      waiting.worker = worker;
      this.busy.set(waiting.id, waiting);
      worker.postMessage({ id: waiting.id, job: waiting.job });
    }
  }

  /** `first` jumps the queue, for something a person is waiting for. */
  run(job: Job, { first = false, signal }: { first?: boolean; signal?: AbortSignal } = {}) {
    return new Promise<Outcome>((done, failed) => {
      const waiting = { id: this.next++, job, first, signal, done, failed };
      const at = first ? this.queue.findIndex((w) => !w.first) : -1;
      if (at < 0) this.queue.push(waiting);
      else this.queue.splice(at, 0, waiting);
      this.feed();
    });
  }

  close() {
    for (const worker of this.all) worker.terminate();
    this.all = [];
    this.free = [];
    this.queue = [];
  }
}

let shared: Pool | undefined;
export const pool = () => (shared ??= new Pool());
