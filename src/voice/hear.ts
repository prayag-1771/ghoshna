// The organiser's voice as text. Saaras recognises the language by itself.
import { LIMITS, PRICE, Refusal } from './guard.ts'
import { transcribe } from './sarvam.ts'
import type { Heard } from './types.ts'

/** Words that matter most in an announcement, so that noise does not turn them into something else. */
export const KEY_TERMS = [
  'gate', 'pandal', 'exit', 'platform', 'main road', 'lane', 'hall', 'queue',
  'গেট', 'প্যান্ডেল', 'মণ্ডপ', 'লাইন', 'বড় রাস্তা',
  'गेट', 'पंडाल', 'मंडप', 'लाइन', 'मुख्य सड़क', 'रांग',
  'கேட்', 'வரிசை', 'గేటు', 'లైన్',
]

const TYPES = ['webm', 'mp4', 'm4a', 'aac', 'ogg', 'mpeg', 'mp3', 'wav', 'wave', 'flac']

/** The browser's content type without its extras, for example "audio/webm;codecs=opus" becomes "audio/webm". */
export function audioType(header: string | null): string {
  const type = (header ?? '').split(';')[0].trim().toLowerCase()
  if (!TYPES.some((t) => type.endsWith(t) || type.endsWith(`x-${t}`))) throw new Refusal(415, 'That recording type is not supported. Please record again in this browser, or type the announcement.')
  return type.replace('video/', 'audio/')
}

export async function readAudio(request: Request): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(request.headers.get('content-length') ?? 0) > LIMITS.audioBytes) throw new Refusal(413, 'That recording is too long. Please keep it under 30 seconds.')
  const audio = new Uint8Array(await request.arrayBuffer())
  return checkAudio(audio)
}

export function checkAudio(audio: Uint8Array<ArrayBuffer>) {
  if (audio.byteLength < 800) throw new Refusal(400, 'Nothing was recorded. Hold the button while you speak.')
  if (audio.byteLength > LIMITS.audioBytes) throw new Refusal(413, 'That recording is too long. Please keep it under 30 seconds.')
  return audio
}

/** What listening to this will cost at most, in paise. Browsers send about 4,000 bytes for a second of speech, or more. */
export const priceOf = (audio: Uint8Array) => PRICE.hearSecond * Math.min(LIMITS.audioSeconds, Math.max(2, audio.byteLength / 4000))

export async function hear(audio: Uint8Array<ArrayBuffer>, type: string, language?: string): Promise<Heard> {
  const start = performance.now()
  const out = await transcribe(audio, { type, language, keyterms: KEY_TERMS })
  if (!out.text) throw new Refusal(422, 'No words were heard. Please speak closer to the phone and try again.')
  return { text: out.text, language: out.language, ms: Math.round(performance.now() - start) }
}
