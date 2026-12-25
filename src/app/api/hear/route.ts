import { allow, answer } from '../../../voice/guard.ts'
import { audioType, hear, priceOf, readAudio } from '../../../voice/hear.ts'

export function POST(request: Request) {
  return answer(async () => {
    const type = audioType(request.headers.get('content-type'))
    const audio = await readAudio(request)
    allow(request, priceOf(audio))
    return Response.json(await hear(audio, type))
  })
}
