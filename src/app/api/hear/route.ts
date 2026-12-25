import { allow, answer, PRICE } from '../../../voice/guard.ts'
import { audioType, hear, readAudio } from '../../../voice/hear.ts'

export function POST(request: Request) {
  return answer(async () => {
    const type = audioType(request.headers.get('content-type'))
    const audio = await readAudio(request)
    // The length is not known before listening, so ten seconds are counted.
    allow(request, PRICE.hearSecond * 10)
    return Response.json(await hear(audio, type))
  })
}
