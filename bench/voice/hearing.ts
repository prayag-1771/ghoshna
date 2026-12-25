// Are the words still right after a phone has recorded them in a crowd?
// Two recorded lines in each language are turned into what browsers send, webm/opus (Chrome, Android) and mp4/aac (iPhone),
// once clean and once with a crowd 10 decibels below the voice. The voices are computer voices, so this is the easy case.
//   node --env-file=.env bench/voice/hearing.ts
import fs from 'node:fs'
import { hear } from '../../src/voice/hear.ts'
import { LINES } from '../../src/voice/lines.ts'
import { SAME, type Heard, type Understood } from '../../src/voice/types.ts'
import { understand } from '../../src/voice/understand.ts'
import { DRAFT, LANGUAGES, type Language } from './draft.ts'
import { MOMENT, pacer } from './lines.ts'
import { SHIPPED } from './places.ts'
import { rawFile, some } from './record.ts'
import { ffmpeg, levelOf, secondsOf } from './sound.ts'

const DIR = '.cache/voice/hearing'
const KEEP = `${DIR}/heard.json`
const QUIETER = 10
const CODES = Object.keys(LANGUAGES) as Language[]
const IDS = ['lane.past', 'hall.out', 'lane.back', 'passage.back', 'hall.stay', 'lane.stop', 'passage.on']

/** Twelve people talking at once in different languages, over the sound of rain. Made from our own recordings. */
async function crowd() {
  const file = `${DIR}/crowd.wav`
  if (fs.existsSync(file)) return file
  const talk = CODES.flatMap((l) => ['rumour.checking', 'passage.on', 'lane.stop'].flatMap((id) => LINES[id].in[l] ?? []).map((x) => rawFile(l, x.text))).filter((f) => fs.existsSync(f)).slice(0, 12)
  const inputs = talk.flatMap((f) => ['-stream_loop', '-1', '-i', f])
  const late = talk.map((_, i) => `[${i}:a]aresample=48000,adelay=${(i * 730) % 3100}:all=1,volume=${-(i % 4) * 2}dB[v${i}]`).join(';')
  await ffmpeg(...inputs, '-f', 'lavfi', '-i', 'anoisesrc=color=pink:amplitude=0.05:seed=7:r=48000', '-filter_complex',
    `${late};${talk.map((_, i) => `[v${i}]`).join('')}[${talk.length}:a]amix=inputs=${talk.length + 1}:normalize=0,atrim=4:40,asetpts=PTS-STARTPTS`, '-t', '36', '-ac', '1', '-ar', '48000', file)
  return file
}

const words = (s: string) => s.normalize('NFC').toLowerCase().split(/[\s.,!?;:।"'’“”-]+/).filter(Boolean)
/** Share of the words that came back right. */
export function wordsRight(said: string, heard: string) {
  const [a, b] = [words(said), words(heard)]
  let row = b.map((_, j) => j + 1)
  a.forEach((w, i) => {
    const next: number[] = []
    b.forEach((v, j) => next.push(Math.min((j ? next[j - 1] : i + 1) + 1, row[j] + 1, (j ? row[j - 1] : i) + (w === v ? 0 : 1))))
    row = next
  })
  return Math.max(0, 1 - (row.at(-1) ?? a.length) / a.length)
}

const main = (u: Understood, group: string) => {
  const { [SAME]: same, ...rest } = u.groups[group]
  const usual = SHIPPED.usual[group]
  return Object.entries({ ...rest, [usual]: rest[usual] + same }).sort((x, y) => y[1] - x[1])[0][0]
}

export async function hearing() {
  fs.mkdirSync(DIR, { recursive: true })
  const kept: Record<string, { heard: Heard; seconds: number; then?: Understood }> = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {}
  const jobs = CODES.flatMap((language, i) => [IDS[i % IDS.length], IDS[(i + 3) % IDS.length]].flatMap((id, k) => {
    const line = LINES[id].in[language]
    const raw = line && rawFile(language, line.text)
    if (!line || !fs.existsSync(raw!)) return []
    // Each line is heard twice: clean in one format, and in a crowd in the other.
    const [one, other] = k ? ['m4a', 'webm'] : ['webm', 'm4a']
    return [{ type: one, noise: false }, { type: other, noise: true }].map((how) => ({ language, id, line, raw: raw!, ...how, key: `${language}|${id}|${how.type}|${how.noise ? 'crowd' : 'clean'}` }))
  }))
  const noise = await crowd()
  const noiseLevel = await levelOf(noise)
  const [listen, ask] = [pacer(500), pacer(1000)]
  try {
    await some(jobs.filter((j) => !kept[j.key]?.then), 2, async (j) => {
      const file = `${DIR}/${j.key.replaceAll('|', '-')}.${j.type}`
      const mix = j.noise ? ['-stream_loop', '-1', '-i', noise, '-filter_complex', `[1:a]volume=${(await levelOf(j.raw)) - QUIETER - noiseLevel}dB[n];[0:a]aresample=48000[v];[v][n]amix=inputs=2:duration=first:normalize=0`] : []
      const as = j.type === 'webm' ? ['-ar', '48000', '-c:a', 'libopus', '-b:a', '32k'] : ['-ar', '44100', '-c:a', 'aac', '-b:a', '64k', '-f', 'mp4', '-movflags', 'frag_keyframe+empty_moov']
      await ffmpeg('-i', j.raw, ...mix, '-ac', '1', ...as, file)
      if (!kept[j.key]) {
        await listen()
        kept[j.key] = { heard: await hear(new Uint8Array(fs.readFileSync(file)), j.type === 'webm' ? 'audio/webm' : 'audio/mp4'), seconds: await secondsOf(j.raw) }
      }
      await ask()
      kept[j.key].then = await understand(kept[j.key].heard.text, MOMENT[DRAFT[j.id].moment], SHIPPED.listeners)
    })
  } finally {
    fs.writeFileSync(KEEP, JSON.stringify(kept, null, 1))
  }
  return jobs.map((j) => {
    const { heard, then, seconds } = kept[j.key]
    const before = { groups: j.line.groups } as Understood
    const groups = Object.keys(j.line.groups)
    return { language: j.language, id: j.id, type: j.type, noise: j.noise, seconds, said: j.line.text, heard: heard.text, ms: heard.ms, words: wordsRight(j.line.text, heard.text), languageRight: heard.language === j.language, sameAnswer: groups.every((g) => main(before, g) === main(then!, g)) }
  })
}

if (import.meta.main) {
  const rows = await hearing()
  const average = (list: number[]) => list.reduce((a, b) => a + b, 0) / (list.length || 1)
  for (const [name, mine] of [['clean', rows.filter((r) => !r.noise)], ['crowd 10 dB below', rows.filter((r) => r.noise)], ['webm', rows.filter((r) => r.type === 'webm')], ['m4a', rows.filter((r) => r.type === 'm4a')]] as const)
    console.log(`${name}: words right ${(average(mine.map((r) => r.words)) * 100).toFixed(0)}%, language right ${mine.filter((r) => r.languageRight).length} of ${mine.length}, crowd does the same ${mine.filter((r) => r.sameAnswer).length} of ${mine.length}`)
  console.log(`${rows.reduce((a, r) => a + r.seconds, 0).toFixed(0)} seconds of speech, middle time ${rows.map((r) => r.ms).sort((a, b) => a - b)[rows.length >> 1]} ms`)
  for (const r of rows.filter((x) => !x.sameAnswer || !x.languageRight || x.words < 0.8)) console.log(`x ${r.language} ${r.id} ${r.type} ${r.noise ? 'crowd' : 'clean'} words ${(r.words * 100).toFixed(0)}% language ${r.languageRight} same ${r.sameAnswer}\n    ${r.said}\n    ${r.heard}`)
}
