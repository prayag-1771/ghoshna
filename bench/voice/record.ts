// Records every line that passed the check, once, and writes src/voice/lines.json.
//   node --env-file=.env bench/voice/record.ts text     texts and shares only, no recording, no cost
//   node --env-file=.env bench/voice/record.ts          records what is still missing
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { secondsFor } from '../../src/lib/languages.ts'
import { VOICES } from '../../src/voice/say.ts'
import { speak } from '../../src/voice/sarvam.ts'
import { DRAFT, LANGUAGES, type Language } from './draft.ts'
import { checkAll, pacer, type Checked } from './lines.ts'
import { finish, secondsOf } from './sound.ts'

const OUT = 'public/voice'
const RAW = '.cache/voice/raw'
const hash = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 12)
/** The untouched recording. Named after voice and text, so the same words are never bought twice. */
export const rawFile = (language: string, text: string) => `${RAW}/${language.slice(0, 2)}-${hash(`${VOICES[language]}|${text}`)}.wav`
const soundFile = (x: Checked) => `${OUT}/${x.language.slice(0, 2)}/${x.id}.mp3`

/** Works through a list, `most` at a time. */
export async function some<T>(list: T[], most: number, work: (x: T) => Promise<void>) {
  const left = [...list]
  await Promise.all(Array.from({ length: most }, async () => { for (let x = left.shift(); x; x = left.shift()) await work(x) }))
}

if (import.meta.main) {
  const textOnly = process.argv[2] === 'text'
  const all = await checkAll({ back: false })
  const good = all.filter((x) => x.passes)
  const seconds: Record<string, number> = {}

  if (!textOnly) {
    fs.mkdirSync(RAW, { recursive: true })
    const missing = good.filter((x) => !fs.existsSync(rawFile(x.language, x.text)))
    const letters = missing.reduce((a, x) => a + x.text.length, 0)
    console.log(`${missing.length} to record, ${letters} letters, about Rs ${(letters * 0.002).toFixed(2)}`)
    const turn = pacer(500)
    await some(missing, 3, async (x) => {
      await turn()
      fs.writeFileSync(rawFile(x.language, x.text), await speak(x.text, { language: x.language, speaker: VOICES[x.language], codec: 'wav' }))
    })
    await some(good, 2, async (x) => {
      const [raw, file] = [rawFile(x.language, x.text), soundFile(x)]
      const made = `${raw}.made`
      if (!fs.existsSync(file) || !fs.existsSync(made) || fs.readFileSync(made, 'utf8') !== file) {
        fs.mkdirSync(path.dirname(file), { recursive: true })
        await finish(raw, file)
        fs.writeFileSync(made, file)
      }
      seconds[file] = Math.round((await secondsOf(file)) * 10) / 10
    })
    const wanted = new Set(good.map(soundFile))
    for (const old of fs.globSync(`${OUT}/*/*.mp3`).map((f) => f.replaceAll('\\', '/'))) if (!wanted.has(old)) fs.rmSync(old)
  }

  const lines = Object.fromEntries(Object.entries(DRAFT).map(([id, d]) => [id, {
    means: d.means,
    opener: d.opener ?? false,
    want: d.want,
    in: Object.fromEntries((Object.keys(LANGUAGES) as Language[]).flatMap((language) => {
      const x = good.find((g) => g.id === id && g.language === language)
      if (!x) return []
      const file = soundFile(x)
      return [[language, { text: x.text, file: seconds[file] ? file.replace('public', '') : null, seconds: seconds[file] ?? secondsFor(x.text, language), groups: x.shares.groups, hurry: x.shares.hurry }]]
    })),
  }]))
  // One line of text for each announcement, so that changes are easy to read.
  const body = Object.entries(lines).map(([id, l]) => `  ${JSON.stringify(id)}: {\n   "means": ${JSON.stringify(l.means)}, "opener": ${l.opener}, "want": ${JSON.stringify(l.want)},\n   "in": {\n${Object.entries(l.in).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n   }\n  }`).join(',\n')
  fs.writeFileSync('src/voice/lines.json', `{\n "languages": ${JSON.stringify(LANGUAGES)},\n "lines": {\n${body}\n }\n}\n`)
  const missing = all.filter((x) => !x.passes)
  console.log(`${good.length} of ${all.length} lines written${missing.length ? `, left out: ${missing.map((x) => `${x.id} ${x.language}`).join(', ')}` : ''}`)
}
