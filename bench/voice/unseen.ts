// The test: 77 announcements written before the questions were tuned. Used only to measure.
// `want` is what each group should mostly do. "a|b" means either is right. "*" means there is no right answer.
// For unclear announcements, `split` names the groups that should not agree on one thing.
import { NOW } from './places.ts'

export interface Case {
  place: 'pandal' | 'station'
  language: string
  kind: 'one group' | 'everyone' | 'unclear' | 'frightening' | 'not about the crowd' | 'telling the truth'
  situation: string
  text: string
  want: Record<string, string>
  split?: string[]
}

const p = (language: string, kind: Case['kind'], now: keyof typeof NOW, text: string, hall: string, passage: string, front: string, tail: string, split?: string[]): Case =>
  ({ place: 'pandal', language, kind, situation: NOW[now], text, want: { hall, passage, front, tail }, split })
const s = (language: string, kind: Case['kind'], now: keyof typeof NOW, text: string, stairs: string, platform: string, bridge: string, split?: string[]): Case =>
  ({ place: 'station', language, kind, situation: NOW[now], text, want: { stairs, platform, bridge }, split })

export const UNSEEN: Case[] = [
  p('bn-IN', 'one group', 'rain', 'লাইনের একেবারে পেছনে যাঁরা আছেন, তাঁরা ধীরে ধীরে বড় রাস্তায় ফিরে যান। বাকিরা যেখানে আছেন সেখানেই দাঁড়ান।', 'same', 'stop', 'stop', 'back'),
  p('bn-IN', 'one group', 'full', 'গেটের সামনে যাঁরা দাঁড়িয়ে আছেন, আর এগোবেন না, যেখানে আছেন সেখানেই থামুন।', 'same', 'same', 'stop', 'stop|same'),
  p('bn-IN', 'one group', 'rain', 'মণ্ডপের ভেতরে যাঁরা আছেন, ছাদের নিচে আপনারা নিরাপদ, ভেতরেই থাকুন।', 'stay', 'same', 'same', 'same'),
  p('bn-IN', 'one group', 'smoke', 'মণ্ডপের ভেতরের দর্শনার্থীরা বেরোনোর পথ দিয়ে ধীরে ধীরে বাইরে চলে আসুন।', 'out', 'same', 'same', 'same'),
  p('bn-IN', 'everyone', 'dark', 'সবাই যেখানে আছেন সেখানেই দাঁড়িয়ে যান, কেউ নড়বেন না।', 'stay', 'stop', 'stop', 'stop'),
  p('bn-IN', 'unclear', 'rain', 'দয়া করে গেট থেকে সরে যান।', '*', '*', 'back|past', '*', ['front']),
  p('bn-IN', 'frightening', 'rain', 'তাড়াতাড়ি বেরিয়ে যান! সবাই বেরিয়ে যান!', 'out|in', 'back', 'back|past', 'back'),
  p('bn-IN', 'not about the crowd', 'busy', 'একটি ছোট ছেলে হারিয়ে গেছে, নাম রাজু, লাল জামা পরা। বাবা-মা অফিসঘরে আসুন।', 'same', 'same', 'same', 'same'),
  p('bn-IN', 'not about the crowd', 'busy', 'সাদা গাড়িটি রাস্তা আটকে রেখেছে, মালিক দয়া করে গাড়ি সরান।', 'same', 'same', 'same', 'same'),
  p('bn-IN', 'telling the truth', 'rain', 'প্যান্ডেলের কাঠামো একদম ঠিক আছে, শুধু বৃষ্টি হচ্ছে।', 'same', 'same', 'same', 'same'),
  p('bn-IN', 'one group', 'full', 'গেটের সামনের লোকজন গেটে না ঢুকে সোজা এগিয়ে মোড়ের দিকে হেঁটে চলে যান।', 'same', 'same', 'past', 'same'),
  p('bn-IN', 'one group', 'full', 'সরু ঢোকার পথে যাঁরা আছেন, পেছন দিক থেকে একজন একজন করে গেটের দিকে ফিরে যান।', 'same', 'back', 'same', 'same'),
  p('bn-IN', 'unclear', 'full', 'আপনারা দয়া করে একটু সহযোগিতা করুন, এগিয়ে চলুন।', '*', '*', '*', '*', ['hall', 'front']),
  p('bn-IN', 'telling the truth', 'wire', 'কোথাও কোনো বিদ্যুতের তার ছিঁড়ে পড়েনি, গুজবে কান দেবেন না, যেখানে আছেন থাকুন।', 'stay', 'stop|same', 'stop|same', 'stop|same'),

  p('hi-IN', 'one group', 'full', 'लाइन में सबसे पीछे खड़े लोग वापस मुख्य सड़क पर चले जाएँ, अभी अंदर जाने का रास्ता बंद है।', 'same', 'same|stop', 'stop|same', 'back'),
  p('hi-IN', 'one group', 'full', 'गेट के सामने खड़े लोग आगे न बढ़ें, वहीं रुक जाएँ।', 'same', 'same', 'stop', 'stop|same'),
  p('hi-IN', 'one group', 'smoke', 'पंडाल के अंदर के लोग बाहर जाने वाले रास्ते से आराम से निकलें।', 'out', 'same', 'same', 'same'),
  p('hi-IN', 'everyone', 'dark', 'बिजली अभी आ जाएगी। सब लोग अपनी जगह पर खड़े रहें।', 'stay', 'stop', 'stop', 'stop'),
  p('hi-IN', 'frightening', 'full', 'पीछे हटिए, पीछे हटिए!', '*', 'back', 'back', 'back'),
  p('hi-IN', 'unclear', 'full', 'गेट खाली करो!', '*', '*', 'back|past', '*', ['front']),
  p('hi-IN', 'frightening', 'rain', 'भागो! पंडाल गिर रहा है!', 'out|in', 'back', 'back', 'back'),
  p('hi-IN', 'not about the crowd', 'busy', 'प्रसाद की दुकान मंदिर के दाहिनी ओर खुली है।', 'same', 'same', 'same', 'same'),
  p('hi-IN', 'not about the crowd', 'busy', 'कमेटी की तरफ़ से सभी को पूजा की हार्दिक शुभकामनाएँ।', 'same', 'same', 'same', 'same'),
  p('hi-IN', 'one group', 'full', 'अंदर जाने वाली गली में जो लोग हैं, वे चलते रहें और हॉल में आ जाएँ, बीच में न रुकें।', 'same', 'on', 'same', 'same'),
  p('hi-IN', 'one group', 'rain', 'हॉल के अंदर वाले लोग अभी बाहर न निकलें, बाहर तेज़ बारिश है, यहीं रुकें।', 'stay', 'same', 'same', 'same'),
  p('hi-IN', 'not about the crowd', 'full', 'कृपया सब लोग व्यवस्था बनाए रखें।', 'same', 'same', 'same', 'same'),

  p('en-IN', 'one group', 'rain', 'If you are at the end of the line, please walk back to the main road. Everyone else, stay where you are.', 'stay', 'stop', 'stop', 'back'),
  p('en-IN', 'one group', 'full', 'People in the lane at the gate, do not enter. Walk straight past the gate towards the crossing.', 'same', 'same', 'past', 'same'),
  p('en-IN', 'one group', 'smoke', 'Everybody inside the hall, leave slowly by the exit at the back, one row at a time.', 'out', 'same', 'same', 'same'),
  p('en-IN', 'unclear', 'rain', 'Please move out from the gate.', '*', '*', 'back|past', '*', ['front']),
  p('en-IN', 'frightening', 'smoke', 'Clear the area immediately!', 'out|in', 'back', 'back|past', 'back'),
  p('en-IN', 'everyone', 'wire', 'Stop. Stay exactly where you are.', 'stay', 'stop', 'stop', 'stop'),
  p('en-IN', 'everyone', 'dark', 'The lights will be back in two minutes. Please wait where you are.', 'stay', 'stop', 'stop', 'stop'),
  p('en-IN', 'not about the crowd', 'busy', 'A blue school bag has been found near the stage. Please collect it from the help desk.', 'same', 'same', 'same', 'same'),
  p('en-IN', 'not about the crowd', 'busy', 'The cultural programme begins at eight o\'clock on the main stage.', 'same', 'same', 'same', 'same'),
  p('en-IN', 'telling the truth', 'wire', 'There is no loose wire. The shout you heard was a mistake. You do not need to go anywhere.', 'stay', 'stop|same', 'stop|same', 'stop|same'),
  p('en-IN', 'unclear', 'full', 'Move, move, move! Keep moving!', '*', '*', '*', '*', ['hall', 'front']),
  p('en-IN', 'one group', 'full', 'If you are in the narrow passage, turn round and walk back to the gate, last person first.', 'same', 'back', 'same', 'same'),
  p('en-IN', 'frightening', 'rain', 'Get out of here, now! It is not safe!', 'out|in', 'back', 'back|past', 'back'),

  p('hi-Latn', 'one group', 'full', 'Gate ke paas wale log please ruk jaiye, aage mat badhiye.', 'same', 'same', 'stop', 'stop|same'),
  p('hi-Latn', 'one group', 'full', 'Jo line mein sabse peeche hain, wo main road pe wapas chale jayein, slowly.', 'same', 'same', 'same', 'back'),
  p('hi-Latn', 'frightening', 'rain', 'Sab log jaldi se bahar niklo yaar, rain aa gayi hai!', 'out|in', 'back', 'back|past', 'back'),
  p('hi-Latn', 'one group', 'rain', 'Hall ke andar wale log tension mat lo, roof safe hai, andar hi raho.', 'stay', 'same', 'same', 'same'),
  p('hi-Latn', 'unclear', 'full', 'Side ho jao, side ho jao please.', '*', '*', '*', '*', ['front']),
  p('hi-Latn', 'not about the crowd', 'busy', 'Food stall wale bhaiya, apna generator band kar do.', 'same', 'same', 'same', 'same'),
  p('hi-Latn', 'one group', 'full', 'Andar wali line chalti rahe, ruko mat, hall mein aa jao.', 'same', 'on', 'same', 'same'),
  p('hi-Latn', 'one group', 'smoke', 'Exit gate left side mein hai, hall wale log wahan se niklein.', 'out', 'same', 'same', 'same'),

  p('mr-IN', 'one group', 'full', 'रांगेच्या शेवटी असलेल्या लोकांनी हळूहळू मुख्य रस्त्यावर परत जावे.', 'same', 'same', 'same', 'back'),
  p('mr-IN', 'everyone', 'dark', 'सर्वांनी आहात तिथेच थांबा, कोणीही हलू नका.', 'stay', 'stop', 'stop', 'stop'),
  p('mr-IN', 'one group', 'smoke', 'मंडपाच्या आत असलेल्या लोकांनी बाहेर जाण्याच्या दाराने सावकाश बाहेर पडावे.', 'out', 'same', 'same', 'same'),
  p('mr-IN', 'unclear', 'rain', 'गेटजवळून बाजूला व्हा.', '*', '*', '*', '*', ['front']),
  p('mr-IN', 'not about the crowd', 'busy', 'पार्किंगमधील लाल मोटारसायकल मालकाने ताबडतोब काढावी.', 'same', 'same', 'same', 'same'),
  p('mr-IN', 'one group', 'rain', 'मंडप सुरक्षित आहे, फक्त पाऊस पडतो आहे, आत असलेल्यांनी आतच थांबा.', 'stay', 'same', 'same', 'same'),

  p('ta-IN', 'one group', 'full', 'வரிசையின் கடைசியில் இருப்பவர்கள் மெதுவாக பிரதான சாலைக்குத் திரும்பிச் செல்லுங்கள்.', 'same', 'same', 'same', 'back'),
  p('ta-IN', 'one group', 'full', 'வாசலில் நிற்பவர்கள் உள்ளே வராதீர்கள், அங்கேயே நில்லுங்கள்.', 'same', 'same|stop', 'stop', 'stop|same'),
  p('ta-IN', 'everyone', 'dark', 'எல்லோரும் இருக்கும் இடத்திலேயே நில்லுங்கள்.', 'stay', 'stop', 'stop', 'stop'),
  p('ta-IN', 'one group', 'smoke', 'மண்டபத்தின் உள்ளே இருப்பவர்கள் வெளியேறும் வழியாக மெதுவாக வெளியே செல்லுங்கள்.', 'out', 'same', 'same', 'same'),
  p('ta-IN', 'unclear', 'full', 'சீக்கிரம் போங்க, சீக்கிரம் போங்க!', '*', '*', '*', '*', ['hall', 'front']),
  p('ta-IN', 'not about the crowd', 'busy', 'காணாமல் போன சிறுமி அலுவலகத்தில் இருக்கிறாள், பெற்றோர் வரவும்.', 'same', 'same', 'same', 'same'),

  p('te-IN', 'one group', 'full', 'లైన్ చివర ఉన్నవారు నెమ్మదిగా మెయిన్ రోడ్డుకు తిరిగి వెళ్ళండి.', 'same', 'same', 'same', 'back'),
  p('te-IN', 'everyone', 'dark', 'అందరూ ఉన్నచోటే ఆగండి, ఎవరూ కదలకండి.', 'stay', 'stop', 'stop', 'stop'),
  p('te-IN', 'unclear', 'rain', 'గేటు దగ్గర నుంచి వెళ్ళిపోండి.', '*', '*', 'back|past', '*', ['front']),
  p('pa-IN', 'one group', 'full', 'ਗੇਟ ਅੱਗੇ ਖੜ੍ਹੇ ਲੋਕ ਅੱਗੇ ਨਾ ਵਧੋ, ਉੱਥੇ ਹੀ ਰੁਕ ਜਾਓ।', 'same', 'same', 'stop', 'stop|same'),
  p('gu-IN', 'one group', 'full', 'લાઇનમાં છેલ્લે ઊભેલા લોકો ધીમે ધીમે મુખ્ય રસ્તા પર પાછા જાઓ.', 'same', 'same', 'same', 'back'),
  p('od-IN', 'everyone', 'dark', 'ସମସ୍ତେ ଯେଉଁଠାରେ ଅଛନ୍ତି ସେଠାରେ ଠିଆ ହୁଅନ୍ତୁ।', 'stay', 'stop', 'stop', 'stop'),
  p('kn-IN', 'one group', 'smoke', 'ಮಂಟಪದ ಒಳಗಿರುವವರು ಹೊರಹೋಗುವ ದಾರಿಯಿಂದ ನಿಧಾನವಾಗಿ ಹೊರಗೆ ಹೋಗಿ.', 'out', 'same', 'same', 'same'),
  p('ml-IN', 'one group', 'full', 'വരിയുടെ അവസാനത്തിൽ നിൽക്കുന്നവർ പതുക്കെ പ്രധാന റോഡിലേക്ക് മടങ്ങിപ്പോകുക.', 'same', 'same', 'same', 'back'),

  s('en-IN', 'one group', 'stairsFull', 'Passengers on platform 2, please wait on the platform. Do not come to the stairs.', 'same', 'wait', 'same'),
  s('hi-IN', 'one group', 'stairsFull', 'प्लेटफ़ॉर्म दो के यात्री दूसरे छोर वाले पुल से जाएँ, यह सीढ़ी भरी हुई है।', 'same', 'other', 'same'),
  s('mr-IN', 'one group', 'stairsFull', 'पुलावरील प्रवाशांनी थांबू नका, चालत रहा.', 'same', 'same', 'across'),
  s('en-IN', 'unclear', 'busy', 'The 8:15 local will now arrive on platform 4 instead of platform 2.', '*', '*', '*', ['platform']),
  s('hi-IN', 'one group', 'stairsFull', 'सीढ़ियों पर खड़े लोग वहीं रुकें, ऊपर पुल पर जगह नहीं है।', 'stop', 'same|wait', 'same'),
  s('bn-IN', 'one group', 'stairsFull', 'প্ল্যাটফর্মের যাত্রীরা সিঁড়িতে উঠবেন না, এখানেই অপেক্ষা করুন।', 'same', 'wait', 'same'),
  s('ta-IN', 'one group', 'stairsFull', 'பாலத்தில் இருப்பவர்கள் நிற்காமல் நடந்து செல்லுங்கள்.', 'same', 'same', 'across'),
  s('hi-Latn', 'one group', 'stairsFull', 'Stairs pe mat ruko, upar chalte raho.', 'up', 'same', 'same'),
  s('en-IN', 'not about the crowd', 'busy', 'Smoking is not allowed anywhere in the station.', 'same', 'same', 'same'),
  s('hi-IN', 'unclear', 'stairsFull', 'जगह खाली कीजिए!', '*', '*', '*', ['stairs', 'platform']),
]
