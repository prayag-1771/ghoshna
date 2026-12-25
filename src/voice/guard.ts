// Keeps a public page from being misused or spending the whole credit.
// Everything is counted in memory, so it starts again when the server restarts, and each running copy counts for itself.
import { SarvamError } from './sarvam.ts'
import type { Problem } from './types.ts'

export const LIMITS = {
  /** Requests one visitor may make in ten minutes. */
  perVisitor: 80,
  /** Paise one visitor may use in a day (100 paise = 1 rupee). */
  visitorPaise: 200,
  /** Paise everybody together may use in a day. */
  dayPaise: Number(process.env.VOICE_PAISE_PER_DAY ?? 800),
  audioBytes: 3_000_000,
  audioSeconds: 30,
  letters: 600,
}

/** Rough prices in paise, from the public price list of December 2026. */
export const PRICE = {
  understand: 0.6,
  hearSecond: 0.82,
  sayLetter: 0.2,
}

export class Refusal extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'Refusal'
    this.status = status
  }
}

const TEN_MINUTES = 600_000
interface Visitor { times: number[]; paise: number }
let day = ''
let spent = 0
let visitors = new Map<string, Visitor>()

const today = (now: number) => new Date(now + 5.5 * 3_600_000).toISOString().slice(0, 10)
const who = (request: Request) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'

/** Call before spending anything. Throws a Refusal with a sentence for the visitor. */
export function allow(request: Request, paise: number, now = Date.now()) {
  // A browser says which website a request comes from. Other websites don't get to spend the credit.
  const from = request.headers.get('origin')
  if (from && (!URL.canParse(from) || new URL(from).host !== request.headers.get('host'))) throw new Refusal(403, 'This only works on the Ghoshna website itself.')
  if (today(now) !== day) {
    day = today(now)
    spent = 0
    visitors = new Map()
  }
  const id = who(request)
  const v = visitors.get(id) ?? { times: [], paise: 0 }
  v.times = v.times.filter((t) => now - t < TEN_MINUTES)
  if (v.times.length >= LIMITS.perVisitor) throw new Refusal(429, 'That was a lot of tries. Please wait a few minutes and go on.')
  if (v.paise + paise > LIMITS.visitorPaise) throw new Refusal(429, 'You have used today\'s share of live listening and speaking. The ready announcements still work.')
  if (spent + paise > LIMITS.dayPaise) throw new Refusal(429, 'Today\'s live listening and speaking is used up. The ready announcements still work, and it starts again tomorrow.')
  v.times.push(now)
  v.paise += paise
  spent += paise
  visitors.set(id, v)
}

/** For tests. */
export function forget() {
  day = ''
}

const problem = (status: number, error: string) => Response.json({ error } satisfies Problem, { status, headers: { 'cache-control': 'no-store' } })

/** Runs a route and turns anything that goes wrong into one plain sentence. */
export async function answer(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work()
  } catch (e) {
    if (e instanceof Refusal) return problem(e.status, e.message)
    if (e instanceof SarvamError) {
      console.error(`voice: ${e.status} ${e.message}`)
      if (e.status === 402) return problem(503, 'The voice service has run out of credit. The ready announcements still work.')
      if (e.status === 429) return problem(503, 'The voice service is busy. Please try again in a few seconds.')
      if (e.status === 401 || e.status === 403) return problem(503, 'The voice service is not set up on this server.')
      if (e.status === 400 || e.status === 422) return problem(422, 'The voice service could not use that. Please try again.')
      return problem(503, 'The voice service did not answer. Please try again.')
    }
    console.error('voice:', e instanceof Error ? e.message : e)
    return problem(500, 'Something went wrong here. Please try again.')
  }
}

/** Reads a JSON body, or says what is wrong with it. */
export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Refusal(400, 'The request was empty or not readable.')
  return body as Record<string, unknown>
}

export function readText(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : ''
  if (!text) throw new Refusal(400, 'Say or type the announcement first.')
  if (text.length > LIMITS.letters) throw new Refusal(413, 'That is too long for an announcement. Please keep it to a few sentences.')
  return text
}
