/** One part of the crowd, and what a person standing there could do. */
export interface Listener {
  id: string
  where: string
  doing: string
  options: Record<string, string>
}

/**
 * What the crowd would do after one sentence.
 * For each listener id: option id -> share of people, adding up to 1.
 * Every listener also gets the option `same`: the sentence is not meant for them, or changes nothing.
 * `hurry` is 0 for calm and 1 for running.
 */
export interface Understood {
  groups: Record<string, Record<string, number>>
  hurry: number
  ms: number
}

/** A spoken sentence as text. `language` looks like "bn-IN". */
export interface Heard {
  text: string
  language: string
  ms: number
}

/** What a volunteer said about a gate. When `sure` is below 0.6, ask again. */
export interface Report {
  gate: string | null
  state: 'blocked' | 'clear' | 'filling' | null
  sure: number
  heard?: Heard
}

/** The option added to every listener. */
export const SAME = 'same'

/** Every route answers with this when something goes wrong. The sentence is written for the person using the page. */
export interface Problem {
  error: string
}
