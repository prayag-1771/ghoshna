import { allow, answer, PRICE, readJson, readText, Refusal } from '../../../voice/guard.ts'
import { readyLine } from '../../../voice/lines.ts'
import { isSpoken, say, VOICES } from '../../../voice/say.ts'

export function POST(request: Request) {
  return answer(async () => {
    const body = await readJson(request)
    const text = readText(body.text)
    // A ready line is already recorded: send the browser to the file. It costs nothing.
    const ready = readyLine(text)
    if (ready?.file) return new Response(null, { status: 303, headers: { location: ready.file } })
    const language = typeof body.language === 'string' ? body.language : ''
    if (!VOICES[language]) throw new Refusal(400, 'Please choose one of the eleven languages to speak in.')
    if (text.length > 320) throw new Refusal(413, 'That is too long to speak at once. Please keep it to two or three sentences.')
    if (!isSpoken(text, language)) allow(request, PRICE.sayLetter * text.length)
    const audio = await say(text, language)
    return new Response(new Uint8Array(audio), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'private, max-age=86400' } })
  })
}
