// Counts how often the crowd would do what the announcement meant.
import fs from 'node:fs'
import path from 'node:path'
import { understand } from '../../src/voice/understand.ts'
import { SAME, type Understood } from '../../src/voice/types.ts'
import { PANDAL, STATION, type Place } from './places.ts'
import type { Case } from './unseen.ts'

const PLACES: Record<Case['place'], Place> = { pandal: PANDAL, station: STATION }
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export interface Result { c: Case; u: Understood }

/** One request a second, kept in a file so a second run costs nothing. */
export async function runAll(cases: Case[], keep?: string, gap = 1050): Promise<Result[]> {
  const saved: Record<string, Understood> = keep && fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep, 'utf8')) : {}
  let slot = Date.now()
  const out = await Promise.all(cases.map(async (c) => {
    const id = `${c.situation}|${c.text}`
    if (!saved[id]) {
      const mine = (slot += gap)
      await wait(mine - gap - Date.now())
      saved[id] = await understand(c.text, c.situation, PLACES[c.place].listeners)
    }
    return { c, u: saved[id] }
  }))
  if (keep) {
    fs.mkdirSync(path.dirname(keep), { recursive: true })
    fs.writeFileSync(keep, JSON.stringify(saved, null, 1))
  }
  return out
}

/** "same" and what the group is already doing lead to the same movement, so they count as one answer. */
export function together(c: Case, group: string, shares: Record<string, number>): Record<string, number> {
  const usual = PLACES[c.place].usual[group]
  const { [SAME]: same = 0, ...rest } = shares
  return { ...rest, [usual]: (rest[usual] ?? 0) + same }
}

export interface Check { c: Case; group: string; want: string; got: string; share: number; right: boolean; addressed: boolean }

export function checks(results: Result[]): Check[] {
  return results.flatMap(({ c, u }) => Object.entries(c.want).filter(([, want]) => want !== '*').map(([group, want]) => {
    const usual = PLACES[c.place].usual[group]
    const all = together(c, group, u.groups[group])
    const [got, share] = Object.entries(all).sort((a, b) => b[1] - a[1])[0]
    const wants = want.split('|').map((w) => (w === SAME ? usual : w))
    return { c, group, want, got, share, right: wants.includes(got), addressed: !wants.includes(usual) }
  }))
}

export const top = (shares: Record<string, number>) => Math.max(...Object.values(shares))
export const count = <T>(list: T[], f: (x: T) => boolean) => `${list.filter(f).length} of ${list.length}`
