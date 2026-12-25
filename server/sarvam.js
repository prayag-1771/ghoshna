// A small client for the Sarvam products Das Din uses.
const BASE = 'https://api.sarvam.ai'

export class SarvamError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function call(path, { json, form, timeout = 15000 }) {
  const key = process.env.SARVAM_API_KEY
  if (!key) throw new SarvamError(503, 'No Sarvam key is set')
  const headers = { 'api-subscription-key': key }
  if (json) headers['Content-Type'] = 'application/json'
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers,
    body: json ? JSON.stringify(json) : form,
    signal: AbortSignal.timeout(timeout),
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new SarvamError(res.status, body.error?.message ?? `Sarvam answered ${res.status}`)
  return body
}

/** Bulbul: text to speech. Returns audio bytes. */
export async function speak(text, { lang, speaker, pace = 0.9, codec = 'mp3', rate = 24000, temperature = 0.4 }) {
  const out = await call('/text-to-speech', {
    json: {
      text,
      language_code: lang,
      model: 'bulbul:v4-flash',
      speaker,
      pace,
      temperature,
      speech_sample_rate: rate,
      output_audio_codec: codec,
    },
  })
  return Buffer.from(out.audios.join(''), 'base64')
}

/** Saaras: speech to text. mode is "transcribe" for their words or "translate" for English. */
export async function hear(wav, { lang = 'unknown', mode = 'transcribe', keyterms } = {}) {
  const form = new FormData()
  form.append('file', new Blob([wav], { type: 'audio/wav' }), 'reply.wav')
  form.append('model', 'saaras:v4')
  form.append('mode', mode)
  form.append('language_code', lang)
  if (keyterms) form.append('keyterms', JSON.stringify(keyterms))
  const out = await call('/speech-to-text', { form })
  return { text: (out.transcript ?? '').trim(), lang: out.language_code, sure: out.language_probability ?? null }
}

/** Sarvam Prism: yes/no, pick-one and score questions, each with a probability. */
export async function decide(state, questions) {
  const out = await call('/v2/systemone', { json: { model: 'sarvam-prism', state, questions } })
  return out.answers
}

/** Sarvam 105B. With a schema the answer comes back as parsed JSON. */
export async function think(messages, { schema, fast = true, maxTokens = 500, temperature = 0.2, timeout = 25000 } = {}) {
  const out = await call('/v2/chat/completions', {
    timeout,
    json: {
      model: fast ? 'sarvam-105b-conversations' : 'sarvam-105b',
      messages,
      temperature,
      max_tokens: maxTokens,
      ...(schema && { response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema } } }),
    },
  })
  const text = out.choices?.[0]?.message?.content ?? ''
  return schema ? JSON.parse(text) : text.trim()
}
