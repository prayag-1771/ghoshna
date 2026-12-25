// Two ways in: JSON {text, gates}, or a form with `audio` (the recording) and `gates` (JSON text).
import { allow, answer, PRICE, readJson, readText, Refusal } from '../../../voice/guard.ts'
import { audioType, checkAudio, hear, priceOf } from '../../../voice/hear.ts'
import { report, type GateName } from '../../../voice/report.ts'

function readGates(value: unknown): GateName[] {
  let list = value
  if (typeof value === 'string') {
    try { list = JSON.parse(value) } catch { list = null }
  }
  const good = Array.isArray(list) && list.length > 0 && list.length <= 40 && list.every((g) => typeof g?.id === 'string' && typeof g?.name === 'string' && g.name.length <= 120)
  if (!good) throw new Refusal(400, 'The place has no gates to report on.')
  return (list as GateName[]).map(({ id, name }) => ({ id, name }))
}

export function POST(request: Request) {
  return answer(async () => {
    if (!(request.headers.get('content-type') ?? '').startsWith('multipart/form-data')) {
      const body = await readJson(request)
      const text = readText(body.text)
      const gates = readGates(body.gates)
      allow(request, PRICE.understand)
      return Response.json(await report(text, gates))
    }
    const form = await request.formData().catch(() => null)
    const audio = form?.get('audio')
    if (!(audio instanceof Blob)) throw new Refusal(400, 'Nothing was recorded. Hold the button while you speak.')
    const gates = readGates(form!.get('gates'))
    const type = audioType(audio.type)
    const bytes = checkAudio(new Uint8Array(await audio.arrayBuffer()))
    allow(request, priceOf(bytes) + PRICE.understand)
    const heard = await hear(bytes, type)
    return Response.json(await report(heard.text, gates, heard))
  })
}
