/** Words that turn into danger over a noisy loudspeaker. In Mumbai in 2017, an inquiry found, "phool" (flower) was taken for "pul" (bridge). */
export interface Alike {
  /** The harmless word. */
  word: string
  /** How it sounds, and what the speaker means by it. */
  says: string
  /** What people may hear instead. */
  heard: string
  /** Endings can follow, as in "in the lane". */
  begins?: true
}

export const ALIKE: Record<string, Alike[]> = {
  'hi-IN': [
    { word: 'आगे', says: 'aage, ahead', heard: 'aag, fire' },
    { word: 'गली', says: 'gali, lane', heard: 'goli, bullet' },
    { word: 'मुड़', says: 'mud, turn', heard: 'mar, die', begins: true },
    { word: 'भाग', says: 'bhaag, part', heard: 'bhaag, run' },
    { word: 'फूल', says: 'phool, flower', heard: 'pul, bridge' },
    { word: 'फुल', says: 'full', heard: 'pul, bridge' },
  ],
  'bn-IN': [
    { word: 'আগে', says: 'age, first', heard: 'agun, fire' },
    { word: 'এগ', says: 'ego, go ahead', heard: 'agun, fire', begins: true },
    { word: 'গলি', says: 'goli, lane', heard: 'guli, bullet', begins: true },
    { word: 'পরে', says: 'pore, later', heard: 'pore, it falls' },
    { word: 'ভাগ', says: 'bhag, part', heard: 'bhag, run' },
    { word: 'ফুল', says: 'phul, flower', heard: 'pul, bridge' },
  ],
  'mr-IN': [
    { word: 'पडा', says: 'pada, go (out)', heard: 'pala, run' },
    { word: 'आत', says: 'aat, inside', heard: 'aag, fire' },
    { word: 'गल्ली', says: 'galli, lane', heard: 'goli, bullet', begins: true },
    { word: 'फूल', says: 'phool, flower', heard: 'pool, bridge' },
  ],
  'gu-IN': [
    { word: 'આગળ', says: 'aagal, ahead', heard: 'aag, fire' },
    { word: 'ગલી', says: 'gali, lane', heard: 'goli, bullet', begins: true },
    { word: 'ભાગ', says: 'bhaag, part', heard: 'bhaag, run' },
    { word: 'ફૂલ', says: 'phool, flower', heard: 'pul, bridge' },
  ],
  'pa-IN': [
    { word: 'ਅੱਗੇ', says: 'agge, ahead', heard: 'agg, fire' },
    { word: 'ਗਲੀ', says: 'gali, lane', heard: 'goli, bullet' },
    { word: 'ਮੁੜ', says: 'mur, turn', heard: 'mar, die' },
    { word: 'ਫੁੱਲ', says: 'phull, flower', heard: 'pul, bridge' },
  ],
  'od-IN': [
    { word: 'ଆଗ', says: 'aga, ahead', heard: 'aag, fire', begins: true },
    { word: 'ଗଳି', says: 'gali, lane', heard: 'guli, bullet', begins: true },
    { word: 'ଫୁଲ', says: 'phula, flower', heard: 'pola, bridge' },
  ],
  'te-IN': [
    { word: 'మండప', says: 'mandapam, the pandal', heard: 'manta, flames', begins: true },
    { word: 'పదండి', says: 'padandi, move along', heard: 'padandi, fall' },
  ],
  'ta-IN': [{ word: 'கொண்டு', says: 'kondu, with', heard: 'kundu, bomb' }],
  'en-IN': [{ word: 'fire exit', says: 'fire exit', heard: 'fire' }],
}

/** Words in a sentence that could be taken for danger. Without a language, every list is tried. */
export function soundsLikeDanger(text: string, language?: string): Alike[] {
  const plain = text.toLowerCase()
  const words = plain.split(/[\s.,!?;:।"'’“”()-]+/)
  const lists = language ? [ALIKE[language] ?? []] : Object.values(ALIKE)
  const found = lists.flat().filter(({ word, begins }) => (word.includes(' ') ? plain.includes(word) : words.some((w) => (begins ? w.startsWith(word) : w === word))))
  return found.filter((a, i) => found.findIndex((b) => b.word === a.word) === i)
}

/** If the small word "not" is lost in the noise, "do not come in" becomes "come in". The ready lines never use it. */
export const NOT = /(^|[\s,.।])(not|no|don't|never|nobody|न|ना|नहीं|मत|नका|नको|नाही|না|নেই|নয়|ন|ના|નહીં|નથી|ਨਾ|ਨਹੀਂ|ନ|ନାହିଁ|வேண்டாம்|లేదు|ಇಲ್ಲ|ഇല്ല)(?=$|[\s,.।])|(இல்லை|ாதீர்கள்|వద్దు|కండి|ಬೇಡಿ|രുത്|ില്ല)(?=$|[\s,.])/i
