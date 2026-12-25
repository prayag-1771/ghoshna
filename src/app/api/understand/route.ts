import { allow, answer, PRICE, readJson, readText, Refusal } from '../../../voice/guard.ts'
import type { Listener } from '../../../voice/types.ts'
import { understand } from '../../../voice/understand.ts'

const isWords = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 300

function readListeners(value: unknown): Listener[] {
  const list = Array.isArray(value) ? value : []
  const good = list.length > 0 && list.length <= 12 && list.every((l) => l && isWords(l.id) && isWords(l.where) && isWords(l.doing) && l.options && typeof l.options === 'object' && Object.keys(l.options).length >= 1 && Object.keys(l.options).length <= 8 && Object.values(l.options).every(isWords))
  if (!good) throw new Refusal(400, 'The place has no groups of people to speak to.')
  return list as Listener[]
}

export function POST(request: Request) {
  return answer(async () => {
    const body = await readJson(request)
    const text = readText(body.text)
    const listeners = readListeners(body.listeners)
    const situation = typeof body.situation === 'string' ? body.situation.slice(0, 400) : ''
    allow(request, PRICE.understand)
    return Response.json(await understand(text, situation, listeners))
  })
}
