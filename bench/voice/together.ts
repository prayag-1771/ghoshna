// Ready lines are played one after another. Does everybody still know which one is meant for them?
//   node --env-file=.env bench/voice/together.ts
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { LINES } from '../../src/voice/lines.ts'
import type { Understood } from '../../src/voice/types.ts'
import { understand } from '../../src/voice/understand.ts'
import { LANGUAGES, type Draft, type Language } from './draft.ts'
import { judge, MOMENT, pacer, show } from './lines.ts'
import { SHIPPED } from './places.ts'

export const SETS: { name: string; moment: Draft['moment']; ids: string[]; want: Record<string, string> }[] = [
  { name: 'too many people: empty the lane both ways, keep the hall', moment: 'full', ids: ['lane.full', 'lane.past', 'lane.back', 'hall.stay'], want: { hall: 'stay', front: 'past', tail: 'back' } },
  { name: 'fire: empty the hall and everything in front of it', moment: 'fire', ids: ['fire.open', 'hall.out', 'lane.past', 'lane.back', 'passage.back'], want: { hall: 'out', passage: 'back', front: 'past|back', tail: 'back' } },
  { name: 'a rumour: stop the lane, keep the hall', moment: 'rumour', ids: ['rumour.checking', 'lane.stop', 'hall.stay'], want: { hall: 'stay', front: 'stop', tail: 'stop' } },
]
const KEEP = '.cache/voice/together.json'
const PLACE = createHash('sha1').update(JSON.stringify(SHIPPED.listeners)).digest('hex').slice(0, 8)

export async function playedTogether() {
  const kept: Record<string, Understood> = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}
  const turn = pacer(1000)
  const jobs = SETS.flatMap((set) => (Object.keys(LANGUAGES) as Language[]).map((language) => ({ set, language, lines: set.ids.map((id) => LINES[id].in[language]?.text) })))
  const rows = await Promise.all(jobs.filter((j) => j.lines.every(Boolean)).map(async ({ set, language, lines }) => {
    const text = lines.join(' ')
    const key = `${PLACE}|${set.moment}|${text}`
    if (!kept[key]) {
      await turn()
      kept[key] = await understand(text, MOMENT[set.moment], SHIPPED.listeners)
    }
    const j = judge(set.want, kept[key])
    // More than half of every group does what was meant for it, and nobody else starts moving.
    return { set: set.name, language, told: j.told, others: j.others, right: j.told > 0.5 && j.others > 0.5, shares: kept[key] }
  })).finally(() => fs.writeFileSync(KEEP, JSON.stringify(kept, null, 1)))
  return rows
}

if (import.meta.main) {
  const rows = await playedTogether()
  for (const { name } of SETS) {
    const mine = rows.filter((r) => r.set === name)
    console.log(`${name}: ${mine.filter((r) => r.right).length} of ${mine.length} languages right, lowest share ${Math.min(...mine.map((r) => r.told)).toFixed(2)}`)
    for (const r of mine.filter((x) => !x.right)) console.log(`  x ${r.language} told ${r.told.toFixed(2)} others ${r.others.toFixed(2)} | ${show(r.shares)}`)
  }
}
