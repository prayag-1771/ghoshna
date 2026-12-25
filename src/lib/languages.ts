/** The languages the app can hear, understand and speak. */
export interface Language {
  code: string;
  name: string;
  /** Its own name for itself. */
  own: string;
  script: RegExp;
  /** Letters spoken in a second, for lines without a recording. */
  pace: number;
}

export const LANGUAGES: Language[] = [
  { code: "bn-IN", name: "Bengali", own: "বাংলা", script: /[ঀ-৿]/, pace: 12 },
  { code: "hi-IN", name: "Hindi", own: "हिन्दी", script: /[ऀ-ॿ]/, pace: 12 },
  { code: "en-IN", name: "English", own: "English", script: /[a-z]/i, pace: 14 },
  { code: "mr-IN", name: "Marathi", own: "मराठी", script: /[ऀ-ॿ]/, pace: 12 },
  { code: "ta-IN", name: "Tamil", own: "தமிழ்", script: /[஀-௿]/, pace: 13 },
  { code: "te-IN", name: "Telugu", own: "తెలుగు", script: /[ఀ-౿]/, pace: 13 },
  { code: "gu-IN", name: "Gujarati", own: "ગુજરાતી", script: /[઀-૿]/, pace: 12 },
  { code: "kn-IN", name: "Kannada", own: "ಕನ್ನಡ", script: /[ಀ-೿]/, pace: 13 },
  { code: "ml-IN", name: "Malayalam", own: "മലയാളം", script: /[ഀ-ൿ]/, pace: 14 },
  { code: "pa-IN", name: "Punjabi", own: "ਪੰਜਾਬੀ", script: /[਀-੿]/, pace: 12 },
  { code: "od-IN", name: "Odia", own: "ଓଡ଼ିଆ", script: /[଀-୿]/, pace: 12 },
];

export const language = (code: string) => LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[2];

/** Which language a sentence is written in. Scripts two languages share go to the one this crowd speaks. */
export function languageOf(text: string, crowd: { code: string }[] = []) {
  const counts = LANGUAGES.map((l) => ({ l, n: [...text].filter((c) => l.script.test(c)).length }));
  const most = Math.max(...counts.map((c) => c.n));
  if (!most) return language("en-IN");
  const same = counts.filter((c) => c.n === most).map((c) => c.l);
  return crowd.map((c) => same.find((l) => l.code === c.code)).find(Boolean) ?? same[0];
}

/** Seconds it takes to say a sentence over a loudspeaker. */
export const secondsFor = (text: string, code: string) =>
  Math.max(2, Math.round(([...text].filter((c) => !/[\s.,!?;:।"'’“”-]/.test(c)).length / language(code).pace) * 10) / 10 + 0.4);
