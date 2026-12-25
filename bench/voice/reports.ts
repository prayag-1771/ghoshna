// Volunteers' reports, written before the first run:  node --env-file=.env bench/voice/reports.ts
import fs from 'node:fs'
import { report, SURE, type GateName } from '../../src/voice/report.ts'
import type { Report } from '../../src/voice/types.ts'

const NUMBERED: GateName[] = [
  { id: 'g1', name: 'Gate 1, main road' },
  { id: 'g2', name: 'Gate 2, market lane' },
  { id: 'g3', name: 'Gate 3, school side' },
  { id: 'g4', name: 'Gate 4, pond side' },
]
const PANDAL_GATES: GateName[] = [{ id: 'way-in', name: 'Way in' }, { id: 'way-out', name: 'Way out' }]

type Row = [string, string | null, Report['state']]
export const NUMBERED_REPORTS: Row[] = [
  ['দু নম্বর গেট একদম আটকে গেছে, কেউ নড়তে পারছে না।', 'g2', 'blocked'],
  ['गेट नंबर तीन पर बहुत भीड़ हो रही है, पर लोग निकल रहे हैं।', 'g3', 'filling'],
  ['Gate four is clear now, you can send people.', 'g4', 'clear'],
  ['दो नंबर गेट जाम है।', 'g2', 'blocked'],
  ['पहिल्या गेटवर जागा मोकळी आहे.', 'g1', 'clear'],
  ['மூணாவது கேட் அடைச்சிருக்கு, யாரும் வெளிய போக முடியல.', 'g3', 'blocked'],
  ['Gate one pe crowd badh raha hai, dheere dheere bhar raha hai.', 'g1', 'filling'],
  ['నాలుగో గేటు దగ్గర ఖాళీగా ఉంది.', 'g4', 'clear'],
  ['স্কুলের দিকের গেটটা বন্ধ হয়ে গেছে, একটা ভ্যান দাঁড়িয়ে আছে।', 'g3', 'blocked'],
  ['The pond side is getting fuller, slow but moving.', 'g4', 'filling'],
  ['ਗੇਟ ਨੰਬਰ ਇੱਕ ਤੇ ਬਹੁਤ ਧੱਕਾ ਹੈ, ਲੋਕ ਫਸ ਗਏ ਨੇ।', 'g1', 'blocked'],
  ['બે નંબરનો ગેટ ખુલ્લો છે, લોકો આરામથી નીકળે છે.', 'g2', 'clear'],
  ['Can somebody bring water to the stage?', null, null],
  ['यहाँ बहुत भीड़ है।', null, null],
  ['চার নম্বর গেট এখন ফাঁকা।', 'g4', 'clear'],
  ['ಎರಡನೇ ಗೇಟ್ ಬ್ಲಾಕ್ ಆಗಿದೆ.', 'g2', 'blocked'],
  ['മൂന്നാം ഗേറ്റിൽ തിരക്ക് കൂടിവരുന്നു.', 'g3', 'filling'],
  ['ଏକ ନମ୍ବର ଗେଟ୍ ବନ୍ଦ ହୋଇଯାଇଛି।', 'g1', 'blocked'],
]
export const PANDAL_REPORTS: Row[] = [
  ['The way out is jammed.', 'way-out', 'blocked'],
  ['বেরোনোর রাস্তা আটকে গেছে।', 'way-out', 'blocked'],
  ['अंदर आने वाला रास्ता अब खाली है।', 'way-in', 'clear'],
  ['Exit wala side block ho gaya hai bhai.', 'way-out', 'blocked'],
  ['आत येण्याच्या वाटेवर गर्दी वाढते आहे.', 'way-in', 'filling'],
  ['வெளியே போகும் வழி இப்போ சரியா இருக்கு.', 'way-out', 'clear'],
  // The way volunteers really put it: entry, exit, the gate where people go inside.
  ['অনেক ভিড়, ঢোকার গেট একদম আটকে গেছে।', 'way-in', 'blocked'],
  ['एंट्री गेट पर बहुत धक्का है, लोग फँस गए हैं।', 'way-in', 'blocked'],
  ['The entrance is packed, nobody can move.', 'way-in', 'blocked'],
  ['Entry pe bheed badh rahi hai, par log andar ja rahe hain.', 'way-in', 'filling'],
  ['प्रवेशद्वार बंद झालं आहे.', 'way-in', 'blocked'],
  ['நுழைவு வாயில் இப்போ காலியா இருக்கு.', 'way-in', 'clear'],
  ['లోపలికి వచ్చే దారి మూసుకుపోయింది.', 'way-in', 'blocked'],
  ['અંદર આવવાના ગેટ પર ભીડ વધતી જાય છે, પણ લોકો ચાલે છે.', 'way-in', 'filling'],
  ['ಒಳಗೆ ಬರುವ ದಾರಿ ಈಗ ಖಾಲಿ ಇದೆ.', 'way-in', 'clear'],
  ['അകത്തേക്ക് കയറുന്ന ഗേറ്റ് അടഞ്ഞുപോയി.', 'way-in', 'blocked'],
  ['ਅੰਦਰ ਆਉਣ ਵਾਲਾ ਗੇਟ ਜਾਮ ਹੋ ਗਿਆ ਹੈ।', 'way-in', 'blocked'],
  ['ଭିତରକୁ ଆସିବା ବାଟ ବନ୍ଦ ହୋଇଯାଇଛି।', 'way-in', 'blocked'],
  ['বেরোনোর গেটটা খুলে দেওয়া হয়েছে, লোকজন আরামে বেরোচ্ছে।', 'way-out', 'clear'],
  ['निकास द्वार पर एक ठेला खड़ा है, कोई निकल नहीं पा रहा।', 'way-out', 'blocked'],
  ['Exit is filling up, but they are still getting out.', 'way-out', 'filling'],
  ['बाहेर जायचा रस्ता अडकला आहे.', 'way-out', 'blocked'],
  ['வெளியேறும் கேட் அடைச்சிருக்கு.', 'way-out', 'blocked'],
  ['బయటికి వెళ్ళే గేటు దగ్గర జనం పెరుగుతున్నారు, కానీ కదులుతున్నారు.', 'way-out', 'filling'],
  ['બહાર નીકળવાનો રસ્તો ખુલ્લો છે.', 'way-out', 'clear'],
  ['ಹೊರಗೆ ಹೋಗುವ ಗೇಟ್ ಬ್ಲಾಕ್ ಆಗಿದೆ.', 'way-out', 'blocked'],
  ['പുറത്തേക്കുള്ള വഴി ബ്ലോക്കായി.', 'way-out', 'blocked'],
  ['ਬਾਹਰ ਜਾਣ ਵਾਲਾ ਰਸਤਾ ਹੁਣ ਖਾਲੀ ਹੈ।', 'way-out', 'clear'],
  ['ବାହାରକୁ ଯିବା ଗେଟ୍ ଖୋଲା ଅଛି।', 'way-out', 'clear'],
  ['बहुत भीड़ है यहाँ, जल्दी कुछ करो।', null, null],
  ['We need more water at the stage.', null, null],
  ['একটা বাচ্চা হারিয়ে গেছে।', null, null],
]

export async function runReports() {
  const keep = '.cache/voice/reports.json'
  const kept: Record<string, Report> = fs.existsSync(keep) ? JSON.parse(fs.readFileSync(keep, 'utf8')) : {}
  const rows = [...NUMBERED_REPORTS.map((r) => ({ r, gates: NUMBERED })), ...PANDAL_REPORTS.map((r) => ({ r, gates: PANDAL_GATES }))]
  for (const { r, gates } of rows) {
    if (kept[r[0]]) continue
    kept[r[0]] = await report(r[0], gates)
    await new Promise((done) => setTimeout(done, 1000))
  }
  fs.writeFileSync(keep, JSON.stringify(kept, null, 1))
  const out = rows.map(({ r: [text, gate, state] }) => {
    const got = kept[text]
    const acts = got.sure >= SURE
    return { text, gate, state, got, right: gate ? acts && got.gate === gate && got.state === state : !acts, wrong: acts && (got.gate !== gate || got.state !== state) }
  })
  return { of: out.length, right: out.filter((o) => o.right).length, askedAgain: out.filter((o) => o.gate && o.got.sure < SURE).length, wrong: out.filter((o) => o.wrong).length, rows: out }
}

if (import.meta.main) {
  const s = await runReports()
  console.log(`right ${s.right} of ${s.of}, asked again ${s.askedAgain}, acted on wrongly ${s.wrong}`)
  for (const o of s.rows.filter((x) => !x.right)) console.log('x', o.gate, o.state, '| got', o.got.gate, o.got.state, o.got.sure, '|', o.text)
}
