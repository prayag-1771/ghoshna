// The published test of understanding:  node --env-file=.env bench/voice/meaning.ts
// Answers are kept in .cache, so a second run costs nothing.
import { FRESH } from './fresh.ts'
import { checks, runAll, together, top, type Result } from './score.ts'
import { UNSEEN } from './unseen.ts'

export function summary(results: Result[]) {
  const all = checks(results)
  const told = all.filter((x) => x.addressed)
  const carry = all.filter((x) => !x.addressed)
  const n = (list: typeof all) => ({ right: list.filter((x) => x.right).length, of: list.length })
  const average = (list: number[]) => Math.round((list.reduce((a, b) => a + b, 0) / (list.length || 1)) * 100) / 100
  const pick = (key: 'language' | 'kind') => Object.fromEntries([...new Set(results.map((r) => r.c[key]))].map((v) => [v, n(all.filter((x) => x.c[key] === v))]))
  const unclear = results.filter((r) => r.c.split)
  const clear = told.filter((x) => !x.c.split && ['one group', 'everyone'].includes(x.c.kind))
  const times = results.map((r) => r.u.ms).sort((a, b) => a - b)
  return {
    announcements: results.length,
    groups: n(all),
    toldToChange: n(told),
    carryOn: n(carry),
    byLanguage: pick('language'),
    byKind: pick('kind'),
    largestShare: {
      clear: average(clear.map((x) => x.share)),
      unclear: average(unclear.flatMap((r) => r.c.split!.map((g) => top(together(r.c, g, r.u.groups[g]))))),
    },
    hurry: Object.fromEntries([...new Set(results.map((r) => r.c.kind))].map((k) => [k, average(results.filter((r) => r.c.kind === k).map((r) => r.u.hurry))])),
    middleTimeMs: times[times.length >> 1],
    unclear: unclear.map((r) => ({ language: r.c.language, text: r.c.text, situation: r.c.situation, shares: Object.fromEntries(r.c.split!.map((g) => [g, r.u.groups[g]])), hurry: r.u.hurry })),
    missed: all.filter((x) => !x.right).map((x) => ({ language: x.c.language, text: x.c.text, group: x.group, expected: x.want, got: x.got, share: x.share })),
  }
}

if (import.meta.main) {
  // first: the first run, before anything was changed. fresh: new sentences after the change. again: the first set after the change.
  for (const [name, cases] of [['first', UNSEEN], ['fresh', FRESH], ['again', UNSEEN]] as const) {
    if (process.argv[2] && !process.argv[2].split(',').includes(name)) continue
    const s = summary(await runAll(cases, `.cache/voice/${name}.json`))
    const f = (x: { right: number; of: number }) => `${x.right} of ${x.of} (${Math.round((100 * x.right) / x.of)}%)`
    console.log(`\n${name}: did what was meant ${f(s.groups)} | told to change ${f(s.toldToChange)} | should carry on ${f(s.carryOn)}`)
    console.log('by kind:', Object.entries(s.byKind).map(([k, v]) => `${k} ${v.right}/${v.of}`).join(', '))
    console.log('by language:', Object.entries(s.byLanguage).map(([k, v]) => `${k} ${v.right}/${v.of}`).join(', '))
    console.log('largest share: clear', s.largestShare.clear, 'unclear', s.largestShare.unclear, '| hurry', JSON.stringify(s.hurry), '| middle time', s.middleTimeMs, 'ms')
    for (const m of s.missed) console.log('x', m.language, m.group, '| expected', m.expected, '| got', m.got, m.share.toFixed(2), '|', m.text)
    for (const u of s.unclear) console.log('~', u.language, u.text, '|', Object.entries(u.shares).map(([g, o]) => `${g}: ${Object.entries(o).filter(([, v]) => v >= 0.08).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v * 100)}%`).join(', ')}`).join(' | '), '| hurry', u.hurry)
  }
}
