// Asks the real service three things once and keeps the raw answers, so that the tests need no network.
//   node --env-file=.env bench/voice/replies.ts
import fs from 'node:fs'
import { SITUATIONS } from '../../src/sim/situation.ts'
import { LINES } from '../../src/voice/lines.ts'
import { questionsFor } from '../../src/voice/report.ts'
import { decide, transcribe } from '../../src/voice/sarvam.ts'
import { understand } from '../../src/voice/understand.ts'
import { SHIPPED } from './places.ts'

const real = globalThis.fetch
let raw: unknown
globalThis.fetch = async (...args: Parameters<typeof fetch>) => {
  const answer = await real(...args)
  raw = await answer.clone().json()
  return answer
}
const kept = async (ask: Promise<unknown>) => (await ask, raw)
const gates = [{ id: 'way-in', name: 'Way in' }, { id: 'way-out', name: 'Way out' }]
const line = LINES['lane.back'].in['hi-IN']!
const replies = {
  understand: await kept(understand(LINES['lane.back'].in['en-IN']!.text, SITUATIONS.full.text, SHIPPED.listeners)),
  hear: await kept(transcribe(new Uint8Array(fs.readFileSync(`public${line.file}`)), { type: 'audio/mpeg' })),
  report: await kept(decide({ who: 'A volunteer at a crowded event reports by phone', gates: gates.map((g) => g.name), report: 'The way out is jammed' }, questionsFor(gates))),
}
fs.writeFileSync('test/voice-replies.json', `${JSON.stringify(replies, null, 1)}\n`)
