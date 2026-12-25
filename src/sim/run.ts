/**
 * One run: a place, something that happens, and what is said. It answers who got
 * packed dangerously tight, where, and how many got out.
 */
import { CALM, Crowd, PRESSED, STAND } from "./crowd.ts";
import { areaAt, type Built } from "./place.ts";
import type { Situation } from "./situation.ts";

/** People per square metre at which a crowd moves people instead of people moving (Fruin, 1993). */
export const DANGER = 7;
/** Seconds of that before somebody counts as caught in a crush. Our own choice: no study we know gives a time. */
export const TOO_LONG = 30;
/** When it happens, and when the announcement starts if nobody says otherwise, in seconds. */
export const HAPPENS = 5;
export const SPOKEN = 30;
export const LASTS = 150;
const DT = 0.1;
/** Chance per second that somebody with nothing else to go by runs along with a neighbour who runs. */
const FOLLOW = 0.15;

/** What each part of the crowd takes from an announcement. */
export interface Speech {
  /** Area id, then option id, then the share of people. What is missing changes nothing. */
  groups: Record<string, Record<string, number>>;
  /** 0 is calm, 1 is running. */
  hurry: number;
  /** Seconds it takes to say. */
  seconds: number;
  /** Share of the crowd that can hear the loudspeakers over the noise. */
  reach: number;
  /** Said once in each of these languages, in this order. `share` of the crowd understands it. */
  tongues?: Said[];
}

/** An announcement in one language. */
export interface Said {
  /** Share of the crowd that understands it. */
  share: number;
  seconds: number;
  /** Area id -> seconds until the line meant for that area is over. People don't wait for lines meant for others. */
  until?: Record<string, number>;
}

export interface Setup {
  built: Built;
  situation: Situation;
  speech: Speech | null;
  /** Share of the people who do what a calm voice tells them. */
  obey: number;
  seed: number;
  seconds?: number;
  /** Second at which the announcement starts. */
  at?: number;
}

/** Positions every half second, so that a run can be played back and dragged. */
export interface Recording {
  every: number;
  frames: number;
  people: number;
  /** Centimetres; 65535 when the person isn't there. */
  xy: Uint16Array;
  /** Sixteenths of a person per square metre. */
  tight: Uint8Array;
  /** 0 as before, 1 pressing or running, 2 doing what the announcement said. */
  mood: Uint8Array;
}

export interface Outcome {
  /** People packed tighter than DANGER for TOO_LONG seconds or more. */
  crushed: number;
  /** The same, counted for every second of the run. */
  curve: number[];
  /** People in danger right now, for every second of the run. */
  now: number[];
  /** People per square metre around the twentieth tightest person, at the worst moment. */
  tightest: number;
  /** The area where it happened, if it did. */
  where: string | null;
  /** People still in the areas that had to be emptied. */
  inside: number;
  /** People who left the place. */
  left: number;
  people: number;
  recording?: Recording;
}

/** What somebody decided to do, and when they start. */
interface Plan {
  at: number;
  goal: number;
  size: number;
  speed: number;
  mood: number;
}

/**
 * A run you can stop in the middle, copy, and carry on. Many announcements can
 * so start from exactly the same moment.
 */
export class Run {
  readonly built: Built;
  readonly situation: Situation;
  readonly seconds: number;
  crowd: Crowd;
  recording?: Recording;
  /** Can be set to something else, to see whether a result depends on it. */
  tooLong = TOO_LONG;
  private step = 0;
  private speech: Speech | null = null;
  private obey = 1;
  /** When newcomers have heard it too, and what share of them. */
  private over = Infinity;
  private heard = 1;
  private mood: Uint8Array;
  private seen: Float32Array;
  private plans = new Map<number, Plan>();
  private danger: Float64Array;
  private coming: number[];
  private curve: number[] = [];
  private now: number[] = [];
  private tightest = 0;
  private left = 0;
  private lost = 0;
  private every: number;

  constructor(built: Built, situation: Situation, seed: number, seconds = LASTS, record = 0) {
    this.built = built;
    this.situation = situation;
    this.seconds = seconds;
    const { place, ground, routes } = built;
    const total = place.crowd.reduce((s, c) => s + c.count, 0);
    const max = total + Math.ceil(place.arrivals.reduce((s, a) => s + (a.perMinute * seconds) / 60, 0)) + 8;
    this.crowd = new Crowd(ground, routes, max, seed);
    this.mood = new Uint8Array(max);
    this.seen = new Float32Array(max);
    this.danger = new Float64Array(place.areas.length + 1);
    this.coming = place.arrivals.map(() => 0);
    this.every = Math.max(1, Math.round((record || 0.5) / DT));
    if (record) {
      const frames = Math.floor(Math.round(seconds / DT) / this.every) + 1;
      this.recording = {
        every: this.every * DT,
        frames,
        people: max,
        xy: new Uint16Array(frames * max * 2).fill(65535),
        tight: new Uint8Array(frames * max),
        mood: new Uint8Array(frames * max),
      };
    }
    const { roll } = this.crowd;
    for (const group of place.crowd)
      for (let k = 0, tries = 0; k < group.count && tries < group.count * 40; tries++) {
        const x = group.rect.x0 + roll() * (group.rect.x1 - group.rect.x0);
        const y = group.rect.y0 + roll() * (group.rect.y1 - group.rect.y0);
        if (!ground.fits(x, y)) continue;
        this.crowd.add({ x, y, goal: this.goal(group.goal) });
        k++;
      }
  }

  /** The same moment again, with what has been recorded until then. */
  copy(): Run {
    const twin: Run = Object.create(Run.prototype);
    const r = this.recording;
    Object.assign(twin, this, {
      crowd: this.crowd.copy(),
      recording: r && { ...r, xy: r.xy.slice(), tight: r.tight.slice(), mood: r.mood.slice() },
      mood: this.mood.slice(),
      seen: this.seen.slice(),
      plans: new Map(this.plans),
      danger: this.danger.slice(),
      coming: this.coming.slice(),
      curve: this.curve.slice(),
      now: this.now.slice(),
    });
    return twin;
  }

  private goal(name: string | null) {
    return name === null ? STAND : this.built.goals.indexOf(name);
  }

  private areaOf(i: number) {
    return areaAt(this.built.place, this.crowd.x[i], this.crowd.y[i]);
  }

  private decide(i: number, option: { goal: string | null }, after: number, hurry: number, mood: number) {
    this.plans.set(this.crowd.id[i], {
      at: this.crowd.t + after,
      goal: this.goal(option.goal),
      size: CALM - hurry * (CALM - PRESSED),
      speed: 1 + 0.35 * hurry,
      mood,
    });
  }

  /** What people do by themselves when it happens. */
  private happens() {
    const { crowd, situation, mood } = this;
    const { place } = this.built;
    const taken = new Set<number>();
    for (const change of situation.alone) {
      const area = place.areas.findIndex((a) => a.id === change.area);
      const option = place.areas[area]?.options.find((o) => o.id === change.option);
      for (let i = 0; i < crowd.n; i++) {
        if (taken.has(i) || this.areaOf(i) !== area || crowd.roll() >= change.share) continue;
        if (change.press) {
          crowd.size[i] = PRESSED;
          mood[crowd.id[i]] = 1;
        } else if (option) {
          taken.add(i);
          this.decide(i, option, crowd.roll() * 6, change.hurry ?? 0, 1);
        }
      }
    }
    if (situation.pace) for (let i = 0; i < crowd.n; i++) crowd.speed[i] *= situation.pace;
  }

  /** Says something to the crowd, now. */
  say(speech: Speech, obey: number) {
    const { crowd } = this;
    const { place } = this.built;
    const tongues: Said[] = speech.tongues ?? [{ share: 1, seconds: speech.seconds }];
    this.speech = speech;
    this.obey = obey;
    this.over = crowd.t + tongues.reduce((sum, t) => sum + t.seconds, 0);
    this.heard = speech.reach * (1 - tongues.reduce((none, t) => none * (1 - t.share), 1));
    // Fear spreads by itself. A calm request reaches only those who listen.
    const listens = speech.reach * (obey + (1 - obey) * speech.hurry);
    for (let i = 0; i < crowd.n; i++) {
      const area = place.areas[this.areaOf(i)];
      const shares = area && speech.groups[area.id];
      if (!shares || crowd.roll() >= listens) continue;
      // Everyone waits for the first language they understand, and in it for the line that is meant for them.
      let wait = 0;
      let clear = false;
      for (const { share, seconds, until } of tongues) {
        clear = share >= 1 || crowd.roll() < share;
        wait += clear ? (until?.[area.id] ?? seconds) : seconds;
        if (clear) break;
      }
      if (!clear) continue;
      let pick = crowd.roll();
      const option = area.options.find((o) => (pick -= shares[o.id] ?? 0) < 0);
      if (!option) continue;
      wait += 0.5 + crowd.roll() * ((1 - speech.hurry) * 11 + 2);
      this.decide(i, option, wait, speech.hurry, 2);
    }
  }

  /** Once a second: people notice what is going on, or run along with those next to them. */
  private spread() {
    const { crowd, plans, mood, situation } = this;
    const { place, goals } = this.built;
    const { noticed } = situation;
    for (let i = 0; i < crowd.n; i++) {
      const id = crowd.id[i];
      if (mood[id] || plans.has(id)) continue;
      if (noticed && crowd.roll() < 1 / noticed.seconds) {
        const area = place.areas[this.areaOf(i)];
        if (area && noticed.areas.includes(area.id)) {
          let pick = crowd.roll();
          const option = area.options.find((o) => (pick -= noticed.options[o.id] ?? 0) < 0);
          if (option) this.decide(i, option, crowd.roll() * 2, noticed.hurry, 1);
          continue;
        }
      }
      const other = crowd.nearby(i);
      if (other < 0 || !mood[crowd.id[other]]) continue;
      const g = crowd.goal[other];
      const hurry = (CALM - crowd.size[other]) / (CALM - PRESSED);
      if (g < 0 || !place.exits.includes(goals[g]) || crowd.roll() >= FOLLOW * hurry) continue;
      this.decide(i, { goal: goals[g] }, 0.5, hurry, 1);
    }
  }

  private arrive(t: number) {
    const { crowd, speech, situation } = this;
    const { place } = this.built;
    const wet = t > HAPPENS && situation.id === "rain";
    place.arrivals.forEach((a, k) => {
      this.coming[k] += (a.perMinute / 60) * DT;
      while (this.coming[k] >= 1) {
        this.coming[k]--;
        // Newcomers hear it too, if it was meant for the end of the line.
        const end = place.areas[areaAt(place, a.rect.x0 + 0.1, (a.rect.y0 + a.rect.y1) / 2)];
        const shares = speech && t > this.over && end ? speech.groups[end.id] : undefined;
        const away = shares ? 1 - (shares.on ?? 0) - (shares.same ?? 0) : 0;
        if (away > 0 && crowd.roll() < away * this.obey * this.heard) continue;
        const x = a.rect.x0 + crowd.roll() * (a.rect.x1 - a.rect.x0);
        const y = a.rect.y0 + 0.3 + crowd.roll() * (a.rect.y1 - a.rect.y0 - 0.6);
        const i = crowd.add({ x, y, goal: this.goal(a.goal), size: wet ? PRESSED : CALM });
        if (i >= 0 && wet) this.mood[crowd.id[i]] = 1;
      }
    });
    // People who made it into the hall find a spot and look.
    if (!place.arrive) return;
    const g = this.goal(place.arrive.goal);
    for (let i = 0; i < crowd.n; i++) if (crowd.goal[i] === g && crowd.y[i] > place.arrive.y && crowd.roll() < 0.02) crowd.goal[i] = STAND;
  }

  /** Carries on until this second. */
  until(seconds: number) {
    const { crowd, plans, mood, recording, every, seen, danger } = this;
    const { place, goals } = this.built;
    const last = Math.round(seconds / DT);
    const tight: number[] = [];
    for (; this.step < last || (this.step === last && seconds >= this.seconds); this.step++) {
      const k = this.step;
      const t = k * DT;
      if (k === Math.round(HAPPENS / DT)) this.happens();
      if (plans.size)
        for (let i = 0; i < crowd.n; i++) {
          const plan = plans.get(crowd.id[i]);
          if (!plan || t < plan.at) continue;
          plans.delete(crowd.id[i]);
          crowd.goal[i] = plan.goal;
          crowd.size[i] = plan.size;
          crowd.speed[i] *= plan.speed;
          mood[crowd.id[i]] = plan.mood;
        }
      this.arrive(t);
      crowd.step(DT);
      for (let i = crowd.n - 1; i >= 0; i--) {
        const g = crowd.goal[i];
        if (g >= 0 && place.exits.includes(goals[g]) && crowd.left(i) < 0.8) {
          crowd.remove(i);
          this.left++;
        }
      }

      const second = k % 10 === 0;
      const frame = recording && k % every === 0;
      if (second || frame) crowd.measure();
      if (second) {
        let inDanger = 0;
        tight.length = 0;
        for (let i = 0; i < crowd.n; i++) {
          const id = crowd.id[i];
          if (crowd.tight[i] > 5) tight.push(crowd.tight[i]);
          if (crowd.tight[i] >= DANGER) {
            inDanger++;
            danger[this.areaOf(i) + 1]++;
            if (seen[id] < this.tooLong && (seen[id] += 1) >= this.tooLong) this.lost++;
          } else if (seen[id] < this.tooLong) seen[id] = Math.max(0, seen[id] - 2);
        }
        if (tight.length > 20) this.tightest = Math.max(this.tightest, tight.sort((a, b) => b - a)[19]);
        if (t > HAPPENS) this.spread();
        this.now.push(inDanger);
        this.curve.push(this.lost);
      }
      if (frame) {
        const f = (k / every) * recording.people;
        for (let i = 0; i < crowd.n; i++) {
          const at = f + crowd.id[i];
          recording.xy[at * 2] = crowd.x[i] * 100;
          recording.xy[at * 2 + 1] = crowd.y[i] * 100;
          recording.tight[at] = Math.min(255, crowd.tight[i] * 16);
          recording.mood[at] = mood[crowd.id[i]];
        }
      }
    }
    return this;
  }

  outcome(): Outcome {
    const { crowd, danger, situation } = this;
    const { place } = this.built;
    const worst = danger.indexOf(Math.max(...danger));
    let inside = 0;
    if (situation.leave)
      for (let i = 0; i < crowd.n; i++) if (situation.leave.includes(place.areas[this.areaOf(i)]?.id)) inside++;
    return {
      crushed: this.lost,
      curve: this.curve,
      now: this.now,
      tightest: this.tightest,
      where: danger[worst] > 0 && worst > 0 ? place.areas[worst - 1].id : null,
      inside,
      left: this.left,
      people: crowd.made,
      recording: this.recording,
    };
  }
}

/** One run from start to end. */
export function run({ built, situation, speech, obey, seed, seconds = LASTS, at = SPOKEN }: Setup, record = 0): Outcome {
  const one = new Run(built, situation, seed, seconds, record).until(at);
  if (speech) one.say(speech, obey);
  return one.until(seconds).outcome();
}
