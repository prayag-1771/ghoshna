// What would each part of the crowd do after hearing this sentence?
// Sarvam Prism answers one question for each group, in a single request. Its probabilities become the shares of the crowd:
// a clear sentence moves one group one way, an unclear one splits it.
import { decide, type Answer, type Question } from './sarvam.ts'
import { SAME, type Listener, type Understood } from './types.ts'

const NOT_FOR_ME = 'Carry on as before, because the announcement speaks only to people in another place, or gives no instruction to anyone'

// People leave by the way they know. Studies of real and practice evacuations keep finding this.
const HABIT = 'Visitors do not know this place well. If they are told to leave but not which way, many go back the way they came in.'

const HURRY = [
  'Nobody hurries: the announcement is calm, or asks people to stay, stop or wait',
  'People walk at a normal pace',
  'People walk fast',
  'People hurry and push past each other',
  'People run for their lives',
]

/** Everything Prism needs to know about the moment, apart from the questions. */
export function stateFor(text: string, situation: string, listeners: Listener[]) {
  return {
    happening: situation,
    crowd: listeners.map((l) => `Some people are ${l.where}, ${l.doing}.`),
    habit: HABIT,
    announcement: text,
  }
}

/** One question for each group. Each one says who the other groups are, so nobody acts on words meant for a neighbour. */
export function questionsFor(listeners: Listener[]): Record<string, Question> {
  const questions: Record<string, Question> = {}
  for (const l of listeners) {
    const others = listeners.filter((o) => o !== l).map((o) => o.where)
    const criteria: Record<string, string> = {}
    for (const [id, words] of Object.entries(l.options)) {
      criteria[id] = `${words}. The announcement speaks to people ${l.where}, or to everybody, and this is what they do`
    }
    criteria[SAME] = NOT_FOR_ME
    questions[l.id] = {
      type: 'choice',
      instructions: `This person is ${l.where}, ${l.doing}.${others.length ? ` This person is not ${others.join(', and not ')}.` : ''} An announcement can speak to one place and then to everyone else. What do the words for this person ask, and what do they do next?`,
      criteria,
    }
  }
  questions.hurry = { type: 'score', instructions: 'How do people move right after hearing this announcement?', criteria: HURRY }
  return questions
}

const round = (v: number) => Math.round(v * 1000) / 1000

export function sharesFrom(answers: Record<string, Answer>, listeners: Listener[]): Pick<Understood, 'groups' | 'hurry'> {
  const groups: Understood['groups'] = {}
  for (const l of listeners) {
    const p = answers[l.id]?.probabilities ?? { [SAME]: 1 }
    const ids = [...Object.keys(l.options), SAME]
    const sum = ids.reduce((a, id) => a + (p[id] ?? 0), 0) || 1
    groups[l.id] = Object.fromEntries(ids.map((id) => [id, round((p[id] ?? 0) / sum)]))
  }
  return { groups, hurry: round(Math.min(1, Math.max(0, (answers.hurry?.score ?? 0) / (HURRY.length - 1)))) }
}

export async function understand(text: string, situation: string, listeners: Listener[]): Promise<Understood> {
  const start = performance.now()
  const { answers } = await decide(stateFor(text, situation, listeners), questionsFor(listeners))
  return { ...sharesFrom(answers, listeners), ms: Math.round(performance.now() - start) }
}
