// Tuning run on the practice announcements:  node --env-file=.env bench/voice/practise.ts
import { PRACTICE } from './practice.ts'
import { checks, count, runAll, together, top } from './score.ts'

const results = await runAll(PRACTICE, process.argv[2])
const all = checks(results)
console.log('group did what was meant:', count(all, (x) => x.right), '| groups that were told to change:', count(all.filter((x) => x.addressed), (x) => x.right), '| groups that should carry on:', count(all.filter((x) => !x.addressed), (x) => x.right))
for (const x of all.filter((y) => !y.right)) console.log('x', x.c.language, x.group, '| want', x.want, '| got', x.got, x.share.toFixed(2), '|', x.c.text)
console.log('unclear ones:')
for (const { c, u } of results.filter((r) => r.c.split)) console.log(' ', c.language, c.text, '|', c.split!.map((g) => `${g} ${JSON.stringify(u.groups[g])}`).join(' '))
const clear = all.filter((x) => x.addressed && !x.c.split && x.right).map((x) => x.share)
console.log('average largest share: clear and addressed', (clear.reduce((a, b) => a + b, 0) / clear.length).toFixed(2), '| unclear', (results.filter((r) => r.c.split).flatMap((r) => r.c.split!.map((g) => top(together(r.c, g, r.u.groups[g])))).reduce((a, b, _, l) => a + b / l.length, 0)).toFixed(2))
console.log('hurry:', results.map((r) => `${r.c.kind.slice(0, 5)} ${r.u.hurry.toFixed(2)}`).join(', '))
