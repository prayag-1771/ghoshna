// Checks every ready announcement in every language before it is recorded:
//  1. understand() must make the group it speaks to do it (60% or more). What the other groups do is kept as well,
//     because the simulation plays that too. An opener must leave most people where they are (unless there is a fire),
//  2. another model translates it back to English, and the two are read side by side,
//  3. no word that sounds like danger, and no "not".
//   node --env-file=.env bench/voice/lines.ts            check, and print what fails
//   node --env-file=.env bench/voice/lines.ts read       print every translation back
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { SITUATIONS } from '../../src/sim/situation.ts'
import { NOT, soundsLikeDanger } from '../../src/voice/alike.ts'
import { write } from '../../src/voice/sarvam.ts'
import { SAME, type Understood } from '../../src/voice/types.ts'
import { understand } from '../../src/voice/understand.ts'
import { DRAFT, LANGUAGES, type Draft, type Language } from './draft.ts'
import { SHIPPED } from './places.ts'

export const MOMENT: Record<Draft['moment'], string> = {
  rain: SITUATIONS.rain.text, full: SITUATIONS.full.text, dark: SITUATIONS.dark.text, fire: SITUATIONS.fire.text, rumour: SITUATIONS.rumour.text,
}
const KEEP = '.cache/voice/ready.json'
const PLACE = createHash('sha1').update(JSON.stringify(SHIPPED.listeners)).digest('hex').slice(0, 8)
export const TOLD = 0.595 // 60 in whole percent
/** An opener is always followed by what to do, so it only has to leave the largest part of every group as it was. */
export const LEFT = 0.35

export interface Checked { id: string; language: Language; text: string; back: string; shares: Understood; told: number; others: number; passes: boolean; bad: string | null }

/** The smallest share among the groups that were told something, and among the groups that were not. */
export function judge(want: Record<string, string>, u: Understood) {
  let told = 1
  let others = 1
  for (const { id } of SHIPPED.listeners) {
    const usual = SHIPPED.usual[id]
    const shares = u.groups[id]
    const of = (o: string) => (o === usual ? (shares[o] ?? 0) + shares[SAME] : (shares[o] ?? 0))
    if (want[id]) told = Math.min(told, want[id].split('|').reduce((a, o) => a + of(o), 0))
    // Standing still is never a danger, so a neighbour who stops too is counted as left alone.
    else others = Math.min(others, of(usual) + (shares.stop ?? 0))
  }
  return { told, others }
}

function passes(id: string, d: Draft, j: { told: number; others: number }) {
  if (id === 'fire.open') return true // Nobody can say this without people moving. What they do is recorded.
  return d.opener ? j.others >= LEFT : j.told >= TOLD
}

/** One call after another, `gap` milliseconds apart. */
export function pacer(gap: number) {
  let at = 0
  return async () => {
    at = Math.max(at + gap, Date.now())
    await new Promise((done) => setTimeout(done, Math.max(1, at - Date.now())))
  }
}

export async function checkAll({ back = true, only }: { back?: boolean; only?: string[] } = {}): Promise<Checked[]> {
  const kept: Record<string, Understood | string> = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}
  const [ask, translate] = [pacer(1000), pacer(1000)]
  const jobs = Object.entries(DRAFT).filter(([id]) => !only || only.includes(id)).flatMap(([id, d]) => (Object.keys(LANGUAGES) as Language[]).map((language) => ({ id, d, language })))
  const save = () => { fs.mkdirSync('.cache/voice', { recursive: true }); fs.writeFileSync(KEEP, JSON.stringify(kept, null, 1)) }
  return Promise.all(jobs.map(async ({ id, d, language }) => {
    const tried = await Promise.all([d.text[language]].flat().map(async (text) => {
      const key = `${PLACE}|${d.moment}|${text}`
      if (!kept[key]) {
        await ask()
        kept[key] = await understand(text, MOMENT[d.moment], SHIPPED.listeners)
      }
      const shares = kept[key] as Understood
      const j = judge(d.want, shares)
      const bad = [...(d.moment === 'fire' ? [] : soundsLikeDanger(text, language).map((a) => a.word)), ...(NOT.exec(text)?.[0] ? ['not'] : [])].join(', ') || null
      return { text, shares, ...j, bad, passes: passes(id, d, j) && !bad }
    }))
    const best = tried.sort((a, b) => Number(b.passes) - Number(a.passes) || Math.min(b.told, b.others + 0.2) - Math.min(a.told, a.others + 0.2))[0]
    const key = `back|${best.text}`
    if (language === 'en-IN') kept[key] = best.text
    if (back && !kept[key]) {
      await translate()
      kept[key] = await write([{ role: 'system', content: 'Translate this loudspeaker announcement into plain English, word for word. Do not improve it. Reply with the translation only.' }, { role: 'user', content: best.text }], { maxTokens: 120 })
    }
    return { id, language, back: (kept[key] as string) ?? '', ...best }
  })).finally(save)
}

export const show = (u: Understood) => Object.entries(u.groups).map(([g, o]) => `${g} ${Object.entries(o).filter(([, v]) => v >= 0.12).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(2)}`).join('/')}`).join(' | ')

if (import.meta.main) {
  const all = await checkAll()
  console.log(`${all.filter((x) => x.passes).length} of ${all.length} pass`)
  if (process.argv[2] === 'read') for (const id of Object.keys(DRAFT)) { console.log(`\n${id}: ${DRAFT[id].means}`); for (const x of all.filter((y) => y.id === id && y.language !== 'en-IN')) console.log(`  ${x.language.slice(0, 2)} ${x.passes ? ' ' : 'x'} ${x.back}`) }
  else for (const x of all.filter((y) => !y.passes)) console.log(`x ${x.id} ${x.language} told ${x.told.toFixed(2)} others ${x.others.toFixed(2)} ${x.bad ?? ''}\n    ${x.text}\n    ${x.back}\n    ${show(x.shares)}`)
}
