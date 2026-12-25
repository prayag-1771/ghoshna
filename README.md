# Ghoshna

**Try the announcement before the crowd hears it.**

**Try it: [ghoshna.vercel.app](https://ghoshna.vercel.app)**

![The front page: a simulated crowd in the rain, and three things you could say to it](docs/front.webp)

Ghoshna (घोषणा, "announcement") is for whoever holds the microphone at a pandal, a temple, a station or a fair. Say what you want to announce, in any of eleven languages. Ghoshna works out what each part of the crowd would do after hearing it, plays that out with a simulated crowd in your own place, and tells you how many people would get caught in a crush. Then it tries the other things you could say and gives you the one that works, recorded in the languages of the crowd.

## Why

A few words can start a rush, or stop it.

- **Kolkata, 17 October 2026.** 19 people died at a Durga Puja pandal after heavy rain began. Police say an announcement told everyone to get out at once because the pandal might collapse, and that it [set off further panic](https://ianslive.in/initial-probe-suggests-combination-of-sudden-rains-misleading-information-and-severe-lapses-in-crowd-management-led-to-kolkata-puja-pandal-stampede--20261018120751). The inquiry is not finished.
- **Mumbai, 29 September 2017.** 23 people died on a station footbridge. The railway's inquiry [found](https://www.thequint.com/news/western-railway-gives-clean-chit-to-authorities-for-elphinstone-tragedy) that "phool" (flower) was heard as "pul" (bridge), so people thought the bridge had fallen.
- **Newcastle, a study from 1991.** With only an alarm bell, people in an underground station took more than eight minutes to start moving. [Told clearly where to go](https://publications.iafss.org/publications/fss/3/843), they needed about one.

The wrong words are hard to spot. This is the same crowd of 1,080 people in the same rain, in an invented pandal with a way in of 3 metres:

| What is said, 5 seconds after the rain starts | Caught in a crush |
| --- | ---: |
| "Everyone leave now, the pandal may collapse!" | 360 |
| "This is only rain. Everyone inside the hall, please leave slowly through the way out." | 96 |
| Nothing | 54 |
| "This is only rain. Everyone in the line outside, please stop where you are." | 0 |

"Caught in a crush" means more than seven people per square metre around someone, for half a minute or longer. Each number is the worst of four runs.

## What you do with it

**Measure your place.** Nine measurements with a tape, and the languages people there understand.

**Check your words.** Type or say them. You see the crowd react, what each group takes from the sentence, and a plain verdict: say it, or don't.

![Checking a sentence: the crowd, the verdict and the curve](docs/check.webp)

**Print the sheet.** One announcement each for rain, a rumour, a power cut, a fire and a lane that is too full. It also says at how many people to close the gate, which helps more than any words.

**On the day.** One large button for each thing that can happen. It plays the announcement in every language of the crowd until you stop it. When a way is blocked, a volunteer says so in their own language, and new words for everything that could happen are worked out right away.

| The desk on a phone | The sheet on paper |
| --- | --- |
| ![Large buttons for rain, a rumour, a power cut, a fire and too many people](docs/desk.webp) | ![The printed sheet with the lines in three languages](docs/sheet.webp) |

A place that has been opened once stays on the phone with its recordings and the simulation, so the desk, the sheet and the search **work without the internet**. Only new words need it. A place can be sent to another phone as a link that holds the measurements and nothing else.

## What Sarvam does in it

- **Works out what people would do.** Every group in the crowd is asked one question: after hearing this, what do you do? Sarvam answers with a probability for each choice, and that share of the simulated group does it. An unclear sentence splits the crowd, as it would in real life.
- **Hears** the announcement and the volunteers at the gates, in eleven languages.
- **Speaks** the lines. 143 recordings ship with the site. Each was translated back to check that it still says the same.

## Can you trust it?

It is compared with measurements before anybody is told anything. [How we know](https://ghoshna.vercel.app/how) has the full picture.

| | |
| --- | --- |
| People through a door, 0.9 to 2.4 m wide ([Seyfried and others](https://arxiv.org/abs/physics/0702004)) | within 8% of the measured flow |
| Walking speed from 0.5 to 4 people per m² ([Weidmann](https://doi.org/10.3929/ethz-a-000687810)) | within 16% of the measured speed |
| What a group takes from a sentence, in eleven languages | right for 94% of the groups in a first test (77 announcements), 89% in a second, harder one (32) |

Nobody knows how many people will listen. So every announcement is tried with few of them listening (35%) and with many (70%), on two different crowds, and the worst run counts.

**What it can't do.** It doesn't see the real crowd, only the measurements you give it. A simulated crowd is not a real one, and no organiser has used it at an event yet. Words alone can't make a rumour or a fire harmless, and the site says so where it matters. Use it to prepare, together with the police and the fire service, and never instead of them.

## Run it

Needs Node 22.18 or newer, and a key from [Sarvam](https://www.sarvam.ai) for hearing, understanding and speaking new words. Everything else works without a key.

```bash
npm install
echo "SARVAM_API_KEY=your-key" > .env
npm run build && npm start        # http://localhost:3000
npm test
```

The numbers on the site come from these scripts:

```bash
node bench/proof.ts               # the comparison with measured crowds
node bench/ready.ts               # the sheets of the two example places
node bench/strategy.ts            # does the search find the best of the 45? In all eight cases tried
node --env-file=.env bench/shown.ts   # the front page: three runs, and 45 announcements compared
```

## How it is built

| Folder | What it does |
| --- | --- |
| `src/sim` | The place, how people move, one run, and the search over announcements |
| `src/voice` | Hearing, understanding and speaking, and the limits that protect the key |
| `src/components`, `src/app` | The pages, with the crowd drawn in 3D |
| `src/lib` | Places, sheets and what is kept on the device |
| `public/sw.js` | Serves a kept place when there is no internet |
| `bench` | The scripts that produce the numbers |

People follow the [collision-free speed model](https://arxiv.org/abs/1512.05597): everyone heads for a goal, keeps a gap to the person in front, and never walks through anyone. Simulations run in the browser, on as many processor cores as it has.

## License

[MIT](LICENSE)
