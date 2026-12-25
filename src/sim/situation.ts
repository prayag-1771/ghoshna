/** What has just happened, and what people do about it if nobody tells them anything. */
export interface Situation {
  id: string;
  name: string;
  /** One sentence, also given to the language model. */
  text: string;
  /** What part of each group does by itself, within a few seconds. */
  alone: { area: string; share: number; option?: string; press?: boolean; hurry?: number }[];
  /** Getting everybody out matters more than keeping them in place. */
  leave?: string[];
  /** Walking speed compared with normal. */
  pace?: number;
}

export const SITUATIONS: Record<string, Situation> = {
  rain: {
    id: "rain",
    name: "Heavy rain",
    text: "Heavy rain has just started. The hall has a roof, the lane outside does not.",
    alone: [
      { area: "front", share: 1, press: true },
      { area: "tail", share: 1, press: true },
      { area: "passage", share: 1, press: true },
    ],
  },
  rumour: {
    id: "rumour",
    name: "A rumour",
    text: "Somebody shouted that the pandal is about to fall. It is not true. Some people have started to run.",
    alone: [
      { area: "hall", share: 0.35, option: "out", hurry: 1 },
      { area: "hall", share: 0.2, option: "in", hurry: 1 },
      { area: "passage", share: 0.6, option: "back", hurry: 1 },
    ],
  },
  dark: {
    id: "dark",
    name: "Power cut",
    text: "The lights have gone out. It is dark inside and outside.",
    alone: [
      { area: "hall", share: 0.3, option: "out", hurry: 0.4 },
      { area: "hall", share: 0.15, option: "in", hurry: 0.4 },
    ],
    pace: 0.7,
  },
  fire: {
    id: "fire",
    name: "Fire",
    text: "There is a fire at the stage inside the hall. Smoke is spreading.",
    alone: [
      { area: "hall", share: 0.25, option: "out", hurry: 0.8 },
      { area: "hall", share: 0.25, option: "in", hurry: 0.8 },
    ],
    leave: ["hall", "passage"],
  },
  full: {
    id: "full",
    name: "Too many people",
    text: "The hall is full and more people keep coming. The weather is dry.",
    alone: [],
  },
};
