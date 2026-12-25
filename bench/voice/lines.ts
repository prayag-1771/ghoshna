// Checks every ready announcement in every language before it is recorded:
//  1. another model translates it back to English, and the two are read side by side,
//  2. understand() must make the group it speaks to do it (70% or more) and leave the others as they were,
//  3. no word that sounds like danger.
//   node --env-file=.env bench/voice/lines.ts            check and print what fails
//   node --env-file=.env bench/voice/lines.ts read       print every back-translation
import fs from 'node:fs'
import { SITUATIONS } from '../../src/sim/situation.ts'
import { write } from '../../src/voice/sarvam.ts'
import { SAME, type Understood } from '../../src/voice/types.ts'
import { understand } from '../../src/voice/understand.ts'
import { DRAFT, LANGUAGES, SOUNDS_LIKE_DANGER, type Draft, type Language } from './draft.ts'
import { SHIPPED } from './places.ts'

export const MOMENT: Record<Draft['moment'], string> = {
  rain: SITUATIONS.rain.text, full: SITUATIONS.full.text, dark: SITUATIONS.dark.text, fire: SITUATIONS.fire.text,
  wire: 'Someone has shouted that a live electric wire has fallen.',
}
const KEEP = '.cache/voice/lines.json'
interface Kept { back?: string; heardAs?: Understood }

export interface Checked { id: string; language: Language; text: string; back: string; shares: Understood; told: number; others: number; passes: boolean; danger: string | null }

/** The smallest share among the groups that were told something, and among the groups that were not. */
export function judge(d: Draft, u: Understood) {
  let told = 1
  let others = 1
  for (const { id } of SHIPPED.listeners) {
    const usual = SHIPPED.usual[id]
    const shares = u.groups[id]
    const of = (o: string) => (o === usual ? (shares[o] ?? 0) + shares[SAME] : (shares[o] ?? 0))
    if (d.want[id]) told = Math.min(told, d.want[id].split('|').reduce((a, o) => a + of(o), 0))
    // Standing still is never a danger, so a neighbour who stops too is counted as left alone.
    else others = Math.min(others, of(usual) + (shares.stop ?? 0))
  }
  return { told, others }
}

export function dangerWord(language: Language, text: string) {
  const words = text.split(/[\s.,।!?-]+/)
  return SOUNDS_LIKE_DANGER[language]?.find((w) => words.includes(w)) ?? null
}

export async function checkAll(): Promise<Checked[]> {
  const kept: Record<string, Kept> = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}
  const lane: Record<string, number> = {}
  const turn = async (name: string, gap: number) => {
    const at = (lane[name] = Math.max((lane[name] ?? 0) + gap, Date.now()))
    await new Promise((done) => setTimeout(done, Math.max(1, at - Date.now())))
  }
  const jobs = Object.entries(DRAFT).flatMap(([id, d]) => (Object.keys(LANGUAGES) as Language[]).map((language) => ({ id, d, language, text: d.text[language] })))
  const out = await Promise.all(jobs.map(async ({ id, d, language, text }) => {
    const k = (kept[`${d.moment}|${text}`] ??= {})
    if (!k.back) {
      if (language === 'en-IN') k.back = text
      else {
        await turn('write', 1050)
        k.back = await write([{ role: 'system', content: 'Translate this loudspeaker announcement into plain English, word for word. Do not improve it. Reply with the translation only.' }, { role: 'user', content: text }], { maxTokens: 120 })
      }
    }
    if (!k.heardAs) {
      await turn('decide', 1050)
      k.heardAs = await understand(text, MOMENT[d.moment], SHIPPED.listeners)
    }
    const j = judge(d, k.heardAs)
    const danger = dangerWord(language, text)
    return { id, language, text, back: k.back, shares: k.heardAs, ...j, danger, passes: j.told >= 0.7 && j.others >= 0.5 && !danger }
  }))
  fs.mkdirSync('.cache/voice', { recursive: true })
  fs.writeFileSync(KEEP, JSON.stringify(kept, null, 1))
  return out
}

if (import.meta.main) {
  const all = await checkAll()
  const show = (u: Understood) => Object.entries(u.groups).map(([g, o]) => `${g} ${Object.entries(o).filter(([, v]) => v >= 0.12).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('/')}`).join(' | ')
  console.log(`${all.filter((x) => x.passes).length} of ${all.length} pass`)
  if (process.argv[2] === 'read') for (const id of Object.keys(DRAFT)) { console.log(`\n${id}: ${DRAFT[id].means}`); for (const x of all.filter((y) => y.id === id && y.language !== 'en-IN')) console.log(`  ${x.language.slice(0, 2)} ${x.passes ? ' ' : 'x'} ${x.back}`) }
  else for (const x of all.filter((y) => !y.passes)) console.log(`x ${x.id} ${x.language} told ${x.told.toFixed(2)} others ${x.others.toFixed(2)} ${x.danger ?? ''}\n    ${x.text}\n    ${x.back}\n    ${show(x.shares)}`)
}
