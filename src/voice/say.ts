// Speaks one sentence in a calm, clear voice.
import { speak } from './sarvam.ts'

/** One voice for each language. */
export const VOICES: Record<string, string> = {
  'bn-IN': 'roopa_bn_conversational',
  'hi-IN': 'simran_hi_news',
  'en-IN': 'simran_en_narration',
  'mr-IN': 'neha_mr_narration',
  'ta-IN': 'meenakshi_ta_narration',
  'te-IN': 'lavanya_te_narration',
  'kn-IN': 'suchitra_kn_narration',
  'ml-IN': 'nimisha_ml_companion',
  'gu-IN': 'pooja_gu_customer',
  'od-IN': 'ipsita_or_customer',
  'pa-IN': 'harpreet_pa_narration',
}

const recent = new Map<string, Buffer>()

export const isSpoken = (text: string, language: string) => recent.has(`${language}|${text}`)

export async function say(text: string, language: string): Promise<Buffer> {
  const id = `${language}|${text}`
  const before = recent.get(id)
  if (before) return before
  const audio = await speak(text, { language, speaker: VOICES[language] })
  recent.set(id, audio)
  if (recent.size > 40) recent.delete(recent.keys().next().value!)
  return audio
}
