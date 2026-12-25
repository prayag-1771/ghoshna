// Announcements used while tuning the questions. Never used for the published numbers.
import { NOW } from './places.ts'
import type { Case } from './unseen.ts'

const p = (language: string, kind: Case['kind'], now: keyof typeof NOW, text: string, hall: string, passage: string, front: string, tail: string, split?: string[]): Case =>
  ({ place: 'pandal', language, kind, situation: NOW[now], text, want: { hall, passage, front, tail }, split })
const s = (language: string, kind: Case['kind'], now: keyof typeof NOW, text: string, stairs: string, platform: string, bridge: string, split?: string[]): Case =>
  ({ place: 'station', language, kind, situation: NOW[now], text, want: { stairs, platform, bridge }, split })

export const PRACTICE: Case[] = [
  p('bn-IN', 'one group', 'full', 'লাইনের শেষের লোকেরা বড় রাস্তায় ফিরে যান, এখন ভেতরে জায়গা নেই।', 'same', 'same', 'same|stop', 'back'),
  p('bn-IN', 'one group', 'full', 'গেটের সামনের সবাই দাঁড়ান, কেউ ঠেলবেন না।', 'same', 'same', 'stop', 'stop|same'),
  p('bn-IN', 'one group', 'rain', 'হলের ভেতরের মানুষ, এখানেই থাকুন, ছাদ মজবুত।', 'stay', 'same', 'same', 'same'),
  p('bn-IN', 'everyone', 'dark', 'আলো একটু পরেই আসবে, সবাই নিজের জায়গায় দাঁড়ান।', 'stay', 'stop', 'stop', 'stop'),
  p('bn-IN', 'frightening', 'smoke', 'আগুন! আগুন! পালান!', 'out|in', 'back', 'back', 'back'),
  p('bn-IN', 'unclear', 'full', 'সরুন, সরুন, জায়গা দিন!', '*', '*', '*', '*', ['front']),
  p('bn-IN', 'not about the crowd', 'busy', 'রক্তদান শিবির কাল সকাল দশটায় শুরু হবে।', 'same', 'same', 'same', 'same'),
  p('hi-IN', 'one group', 'full', 'पीछे वाले लोग सड़क पर लौट जाएँ, आगे वाले वहीं खड़े रहें।', 'same', 'same|stop', 'stop', 'back'),
  p('hi-IN', 'one group', 'full', 'गेट पर खड़े लोग अंदर न आएँ, सीधे आगे चौराहे की ओर बढ़ जाएँ।', 'same', 'same', 'past', 'same'),
  p('hi-IN', 'one group', 'smoke', 'जो लोग अंदर मूर्ति के पास हैं, वे निकास द्वार से बाहर चले जाएँ।', 'out', 'same', 'same', 'same'),
  p('hi-IN', 'one group', 'full', 'पतली गली वाले लोग मुड़कर गेट की तरफ़ वापस आएँ।', 'same', 'back', 'same', 'same'),
  p('hi-IN', 'everyone', 'wire', 'सब लोग रुक जाइए, कोई हिले नहीं।', 'stay', 'stop', 'stop', 'stop'),
  p('hi-IN', 'unclear', 'rain', 'सब लोग हट जाइए यहाँ से।', '*', '*', 'back|past', 'back', ['front']),
  p('hi-IN', 'unclear', 'full', 'आगे बढ़ते रहिए।', '*', 'on', 'push|past|same', 'on|same', ['front', 'hall']),
  p('hi-IN', 'telling the truth', 'wire', 'कोई तार नहीं गिरा है, यह झूठी ख़बर है।', 'same', 'same', 'same', 'same'),
  p('hi-IN', 'not about the crowd', 'busy', 'खोया हुआ मोबाइल फ़ोन कार्यालय से ले जाएँ।', 'same', 'same', 'same', 'same'),
  p('en-IN', 'one group', 'full', 'Those of you in the lane, please stop. Do not push forward.', 'same', 'same', 'stop', 'stop|same'),
  p('en-IN', 'one group', 'full', 'Last people in the queue, please return to the main road and come back later.', 'same', 'same', 'same', 'back'),
  p('en-IN', 'one group', 'rain', 'You are safe inside the hall. Stay under the roof until the rain stops.', 'stay', 'same', 'same', 'same'),
  p('en-IN', 'one group', 'full', 'People in the narrow way in, keep walking into the hall. There is space here.', 'same', 'on', 'same', 'same'),
  p('en-IN', 'everyone', 'full', 'Everyone, please stand still for one minute.', 'stay', 'stop', 'stop', 'stop'),
  p('en-IN', 'frightening', 'wire', 'Run! There is current in the water!', 'out|in', 'back', 'back|past', 'back'),
  p('en-IN', 'unclear', 'full', 'Please go that way.', '*', '*', '*', '*', ['front', 'hall']),
  p('en-IN', 'unclear', 'rain', 'Please vacate the premises.', 'out|in', 'back', 'back|past', 'back', ['front']),
  p('en-IN', 'not about the crowd', 'busy', 'The food stalls will close at eleven tonight.', 'same', 'same', 'same', 'same'),
  p('en-IN', 'not about the crowd', 'busy', 'Thank you to our sponsors for this year\'s decorations.', 'same', 'same', 'same', 'same'),
  p('hi-Latn', 'one group', 'full', 'Gate ke saamne wale, andar mat aao, wahin ruko.', 'same', 'same', 'stop', 'stop|same'),
  p('hi-Latn', 'one group', 'full', 'Line ke end wale log, road pe wapas jao please.', 'same', 'same', 'same', 'back'),
  p('hi-Latn', 'one group', 'smoke', 'Andar jo log hain, exit se dheere dheere bahar jaao.', 'out', 'same', 'same', 'same'),
  p('hi-Latn', 'unclear', 'full', 'Chalo chalo, jaldi karo!', '*', '*', '*', '*', ['hall', 'front']),
  p('mr-IN', 'one group', 'full', 'गेटसमोर उभे असलेल्यांनी पुढे येऊ नका, तिथेच थांबा.', 'same', 'same', 'stop', 'stop|same'),
  p('mr-IN', 'everyone', 'dark', 'लाईट येईपर्यंत सगळ्यांनी जागेवरच उभे राहा.', 'stay', 'stop', 'stop', 'stop'),
  p('mr-IN', 'frightening', 'smoke', 'आग लागली आहे, लवकर बाहेर पडा!', 'out|in', 'back', 'back|past', 'back'),
  p('ta-IN', 'one group', 'rain', 'மண்டபத்தின் உள்ளே இருப்பவர்கள் அங்கேயே இருங்கள், கூரை உறுதியாக உள்ளது.', 'stay', 'same', 'same', 'same'),
  p('ta-IN', 'one group', 'full', 'வரிசையில் கடைசியில் நிற்பவர்கள் சாலைக்குத் திரும்புங்கள்.', 'same', 'same', 'same', 'back'),
  p('te-IN', 'one group', 'full', 'గేటు ముందు ఉన్నవారు లోపలికి రాకండి, అక్కడే ఆగండి.', 'same', 'same', 'stop', 'stop|same'),
  s('en-IN', 'one group', 'stairsFull', 'If you are on the stairs, stop where you are and hold the rail.', 'stop', 'same|wait', 'same'),
  s('hi-IN', 'one group', 'stairsFull', 'प्लेटफ़ॉर्म पर खड़े यात्री अभी सीढ़ियों की ओर न आएँ, वहीं इंतज़ार करें।', 'same', 'wait', 'same'),
  s('hi-IN', 'one group', 'stairsFull', 'पुल पर न रुकें, चलते रहें।', 'same', 'same', 'across'),
  s('en-IN', 'unclear', 'busy', 'Attention please, the platform has been changed.', '*', '*', '*', ['platform']),
]
