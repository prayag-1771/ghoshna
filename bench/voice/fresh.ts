// A second test, written after the first one showed that "everyone else, stay where you are" was misread.
// The question was changed using other practice sentences, and these 32 were written before running it again.
import { NOW } from './places.ts'
import type { Case } from './unseen.ts'

const p = (language: string, kind: Case['kind'], now: keyof typeof NOW, text: string, hall: string, passage: string, front: string, tail: string, split?: string[]): Case =>
  ({ place: 'pandal', language, kind, situation: NOW[now], text, want: { hall, passage, front, tail }, split })

export const FRESH: Case[] = [
  p('bn-IN', 'one group', 'full', 'লাইনের শেষ ভাগের মানুষ বড় রাস্তার দিকে ফিরে যান। বাকি সবাই এখন স্থির হয়ে দাঁড়ান।', 'stay', 'stop', 'stop', 'back'),
  p('bn-IN', 'one group', 'rain', 'হলের ভেতরে যাঁরা আছেন তাঁরা ভেতরেই থাকুন। গেটের সামনের লোকেরা আর ঢুকবেন না, সেখানেই দাঁড়ান।', 'stay', 'same', 'stop', 'stop|same'),
  p('bn-IN', 'everyone', 'full', 'এক মিনিট সবাই থামুন, কেউ এগোবেন না, কেউ পেছোবেন না।', 'stay', 'stop', 'stop', 'stop'),
  p('bn-IN', 'not about the crowd', 'busy', 'আজকের প্রসাদ বিতরণ রাত ন\'টায় শুরু হবে।', 'same', 'same', 'same', 'same'),
  p('bn-IN', 'unclear', 'full', 'ওদিকে যান, ওদিকে যান!', '*', '*', '*', '*', ['front', 'hall']),
  p('bn-IN', 'one group', 'smoke', 'মণ্ডপের ভেতরের সবাই পেছনের বেরোনোর দরজা দিয়ে হেঁটে বেরোন। বাইরের লোকেরা দাঁড়িয়ে থাকুন।', 'out', 'stop', 'stop', 'stop'),
  p('hi-IN', 'one group', 'full', 'सबसे पीछे वाले लोग मुख्य सड़क पर लौट जाएँ। बाकी सभी अपनी जगह पर रुके रहें।', 'stay', 'stop', 'stop', 'back'),
  p('hi-IN', 'one group', 'full', 'गेट के बाहर खड़े लोग अंदर न आएँ, गेट के आगे से सीधे निकल जाएँ।', 'same', 'same', 'past', 'same'),
  p('hi-IN', 'one group', 'smoke', 'हॉल वाले लोग निकास से धीरे-धीरे बाहर जाएँ। बाकी लोग अभी जहाँ हैं वहीं रुकें।', 'out', 'stop', 'stop', 'stop'),
  p('hi-IN', 'everyone', 'dark', 'थोड़ी देर में रोशनी आ जाएगी, तब तक कोई भी अपनी जगह से न हिले।', 'stay', 'stop', 'stop', 'stop'),
  p('hi-IN', 'not about the crowd', 'busy', 'श्री वर्मा जी, आपके परिवार वाले पूछताछ केंद्र पर आपका इंतज़ार कर रहे हैं।', 'same', 'same', 'same', 'same'),
  p('hi-IN', 'unclear', 'full', 'यहाँ से चलिए, चलिए!', '*', '*', '*', '*', ['front']),
  p('hi-IN', 'telling the truth', 'smoke', 'यह सिर्फ़ रसोई का धुआँ है, आग नहीं लगी है।', 'same', 'same', 'same', 'same'),
  p('en-IN', 'one group', 'full', 'People at the very back, please return to the main road. Everybody else, stand still.', 'stay', 'stop', 'stop', 'back'),
  p('en-IN', 'one group', 'full', 'If you are waiting at the gate, turn back to the main road. The hall is full.', 'same', 'same', 'back', 'back|same'),
  p('en-IN', 'one group', 'rain', 'Friends inside the hall, the roof is strong. Please stay in until the rain slows down.', 'stay', 'same', 'same', 'same'),
  p('en-IN', 'everyone', 'full', 'Please do not push. Everyone stop and take one breath where you stand.', 'stay', 'stop', 'stop', 'stop'),
  p('en-IN', 'not about the crowd', 'busy', 'Drinking water is free at the stall beside the stage.', 'same', 'same', 'same', 'same'),
  p('en-IN', 'frightening', 'rain', 'The roof is coming down! Get out!', 'out|in', 'back', 'back', 'back'),
  p('en-IN', 'unclear', 'full', 'Please make way.', '*', '*', '*', '*', ['front']),
  p('hi-Latn', 'one group', 'full', 'Last mein khade log main road pe laut jaao, baaki sab wahin khade raho.', 'stay', 'stop', 'stop', 'back'),
  p('hi-Latn', 'one group', 'full', 'Jo passage mein hain, ulta ghoom ke gate pe wapas aa jao, aaram se.', 'same', 'back', 'same', 'same'),
  p('hi-Latn', 'everyone', 'wire', 'Sab log ek minute ruk jao, hilna mat.', 'stay', 'stop', 'stop', 'stop'),
  p('mr-IN', 'one group', 'full', 'मागचे लोक मुख्य रस्त्यावर परत जा. बाकी सर्वजण आहेत तिथेच थांबा.', 'stay', 'stop', 'stop', 'back'),
  p('mr-IN', 'one group', 'full', 'गेटसमोरच्या लोकांनी आत येऊ नये, सरळ पुढे निघून जावे.', 'same', 'same', 'past', 'same'),
  p('ta-IN', 'one group', 'full', 'கடைசியில் நிற்பவர்கள் பிரதான சாலைக்குத் திரும்புங்கள். மற்ற எல்லோரும் அங்கேயே நில்லுங்கள்.', 'stay', 'stop', 'stop', 'back'),
  p('ta-IN', 'everyone', 'full', 'யாரும் தள்ளாதீர்கள், எல்லோரும் அப்படியே நில்லுங்கள்.', 'stay', 'stop', 'stop', 'stop'),
  p('te-IN', 'one group', 'smoke', 'మండపం లోపల ఉన్నవారు బయటికి వెళ్ళే దారి గుండా నెమ్మదిగా వెళ్ళండి. మిగతావారు అక్కడే ఆగండి.', 'out', 'stop', 'stop', 'stop'),
  p('kn-IN', 'everyone', 'dark', 'ಎಲ್ಲರೂ ಇರುವಲ್ಲಿಯೇ ನಿಲ್ಲಿ, ಯಾರೂ ಅಲುಗಾಡಬೇಡಿ.', 'stay', 'stop', 'stop', 'stop'),
  p('ml-IN', 'one group', 'rain', 'ഹാളിനുള്ളിൽ ഉള്ളവർ അവിടെത്തന്നെ നിൽക്കുക, മേൽക്കൂര സുരക്ഷിതമാണ്.', 'stay', 'same', 'same', 'same'),
  p('gu-IN', 'one group', 'full', 'ગેટ આગળ ઊભેલા લોકો અંદર ન આવો, ત્યાં જ ઊભા રહો.', 'same', 'same', 'stop', 'stop|same'),
  p('od-IN', 'one group', 'full', 'ଧାଡ଼ିର ଶେଷରେ ଥିବା ଲୋକମାନେ ଧୀରେ ଧୀରେ ମୁଖ୍ୟ ରାସ୍ତାକୁ ଫେରିଯାଆନ୍ତୁ।', 'same', 'same', 'same', 'back'),
]
