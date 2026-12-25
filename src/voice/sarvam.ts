// A small client for the Sarvam services Ghoshna uses. The key stays on the server and is never logged.
const BASE = 'https://api.sarvam.ai'

export class SarvamError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.name = 'SarvamError'
    this.status = status
  }
}

const TRY_AGAIN = new Set([429, 500, 502, 503, 504])
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

interface Ask {
  json?: unknown
  form?: () => FormData
  timeout?: number
  tries?: number
}

/** One request, tried again with a growing pause when the service is busy. */
async function call<T>(path: string, { json, form, timeout = 12_000, tries = 3 }: Ask): Promise<T> {
  const key = process.env.SARVAM_API_KEY
  if (!key) throw new SarvamError(503, 'SARVAM_API_KEY is not set on the server')
  for (let n = 1; ; n++) {
    let status = 504
    let message = 'Sarvam did not answer in time'
    try {
      const res = await fetch(BASE + path, {
        method: 'POST',
        headers: { 'api-subscription-key': key, ...(json ? { 'Content-Type': 'application/json' } : {}) },
        body: json ? JSON.stringify(json) : form!(),
        signal: AbortSignal.timeout(timeout),
      })
      const body = await res.json().catch(() => ({}))
      if (res.ok) return body as T
      status = res.status
      message = body?.error?.message ?? `Sarvam answered ${res.status}`
    } catch (e) {
      if (!(e instanceof Error)) throw e
      // Timeouts and broken connections are worth another try.
    }
    if (n >= tries || !TRY_AGAIN.has(status)) throw new SarvamError(status, message)
    await wait(400 * 2 ** n * (0.8 + Math.random() * 0.4))
  }
}

export interface Question {
  type: 'choice' | 'score' | 'noul'
  instructions: string
  criteria?: Record<string, string> | string[]
}
export interface Answer {
  type: string
  choice?: string
  probabilities?: Record<string, number>
  score?: number
  noul?: number
}

/** Sarvam Prism: picks from given options and returns a probability for each. It never writes text. */
export async function decide(state: unknown, questions: Record<string, Question>, options: Pick<Ask, 'timeout' | 'tries'> = {}) {
  const out = await call<{ answers: Record<string, Answer>; usage?: { input_tokens: number } }>('/v2/systemone', {
    json: { model: 'sarvam-prism', state, questions },
    ...options,
  })
  return { answers: out.answers, tokens: out.usage?.input_tokens ?? 0 }
}

/** Saaras: speech to text, up to 30 seconds. Leave the language out to have it recognised. */
export async function transcribe(audio: Uint8Array<ArrayBuffer>, { type, language = 'unknown', keyterms }: { type: string; language?: string; keyterms?: string[] }) {
  const ending = type.includes('mp4') || type.includes('m4a') ? 'm4a' : type.includes('webm') ? 'webm' : type.includes('ogg') ? 'ogg' : type.includes('mpeg') ? 'mp3' : 'wav'
  const out = await call<{ transcript?: string; language_code?: string | null; language_probability?: number | null }>('/speech-to-text', {
    form: () => {
      const form = new FormData()
      form.append('file', new Blob([audio], { type }), `voice.${ending}`)
      form.append('model', 'saaras:v4')
      form.append('mode', 'transcribe')
      form.append('language_code', language)
      if (keyterms?.length) form.append('keyterms', JSON.stringify(keyterms))
      return form
    },
  })
  return { text: (out.transcript ?? '').trim(), language: out.language_code ?? 'unknown', sure: out.language_probability ?? null }
}

/** Bulbul: text to speech. Returns the bytes of one audio file. */
export async function speak(text: string, { language, speaker, pace = 0.92, codec = 'mp3', rate = 24000, temperature = 0.3 }: { language: string; speaker: string; pace?: number; codec?: string; rate?: number; temperature?: number }) {
  const out = await call<{ audios: string[] }>('/text-to-speech', {
    timeout: 20_000,
    json: { text, language_code: language, model: 'bulbul:v4-flash', speaker, pace, temperature, speech_sample_rate: rate, output_audio_codec: codec },
  })
  return Buffer.from(out.audios.join(''), 'base64')
}

/** Sarvam 105B, used only while preparing the ready lines (translating back). Never used during an announcement. */
export async function write(messages: { role: 'system' | 'user' | 'assistant'; content: string }[], { fast = true, maxTokens = 400 }: { fast?: boolean; maxTokens?: number } = {}) {
  const out = await call<{ choices?: { message?: { content?: string } }[] }>('/v2/chat/completions', {
    timeout: 40_000,
    json: { model: fast ? 'sarvam-105b-conversations' : 'sarvam-105b', messages, temperature: 0, max_tokens: maxTokens },
  })
  return (out.choices?.[0]?.message?.content ?? '').trim()
}
