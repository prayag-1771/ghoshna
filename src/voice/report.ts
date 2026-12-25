// "Gate two is jammed." A volunteer says it in any language; Prism picks the gate from the list, and its state.
import { decide, type Answer, type Question } from './sarvam.ts'
import type { Heard, Report } from './types.ts'

export interface GateName { id: string; name: string }

/** Below this, ask the volunteer to say it again. */
export const SURE = 0.6
const NONE = 'none'

const STATES = {
  blocked: 'People cannot get through: it is jammed, blocked, stuck, shut, or dangerously packed',
  filling: 'It is getting crowded or fuller, but people are still getting through',
  clear: 'It is open, empty or free again, and people are getting through easily',
  [NONE]: 'The report does not say how crowded or open it is',
}

export function questionsFor(gates: GateName[]): Record<string, Question> {
  return {
    gate: {
      type: 'choice',
      instructions: 'Which gate or way does the volunteer talk about? Numbers can be spoken in any language.',
      criteria: { ...Object.fromEntries(gates.map((g) => [g.id, `The volunteer talks about "${g.name}"`])), [NONE]: 'The volunteer names no gate or way from this list' },
    },
    state: { type: 'choice', instructions: 'What does the volunteer say about it now?', criteria: STATES },
  }
}

export function reportFrom(answers: Record<string, Answer>): Report {
  const read = (a?: Answer) => ({ id: a?.choice && a.choice !== NONE ? a.choice : null, p: a?.choice ? (a.probabilities?.[a.choice] ?? 0) : 0 })
  const gate = read(answers.gate)
  const state = read(answers.state)
  const sure = gate.id && state.id ? Math.min(gate.p, state.p) : 0
  return { gate: gate.id, state: state.id as Report['state'], sure: Math.round(sure * 1000) / 1000 }
}

export async function report(text: string, gates: GateName[], heard?: Heard): Promise<Report> {
  const { answers } = await decide({ who: 'A volunteer at a crowded event reports by phone', gates: gates.map((g) => g.name), report: text }, questionsFor(gates))
  return { ...reportFrom(answers), ...(heard && { heard }) }
}
