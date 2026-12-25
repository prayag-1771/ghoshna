# Ghoshna

**Try the announcement before the crowd hears it.**

Ghoshna (घोषणा, "announcement") is for the person holding the microphone at a pandal, a temple, a station or a rally. You say what you are about to announce. Ghoshna works out what each part of the crowd would do after hearing it, plays that out on a simulated crowd in a map of your own place, and tells you whether people would get crushed. If they would, it searches for an instruction that works and says that one instead, in the languages of the crowd.

> Being built right now. The simulation and the search work. The voice part and the pages are next.

## Why

Words have started crushes, and words have made them worse.

- **Kolkata, 17 October 2026.** At least 19 people died at a Durga Puja pandal when heavy rain began. Police [suspect](https://ianslive.in/initial-probe-suggests-combination-of-sudden-rains-misleading-information-and-severe-lapses-in-crowd-management-led-to-kolkata-puja-pandal-stampede--20261018120751) that an announcement asking everyone to leave at once made the rush worse. The inquiry is not finished.
- **Mumbai, 29 September 2017.** 23 people died on a station footbridge. The railway's inquiry [found](https://www.thequint.com/news/western-railway-gives-clean-chit-to-authorities-for-elphinstone-tragedy) that "phool" (flower) was heard as "pul" (bridge), so people thought the bridge had fallen.

You cannot hear whether a sentence is dangerous. In our simulated pandal, politely asking the people inside to leave crushes more people than saying nothing.

| Said when the rain starts | People crushed, 4 runs |
| --- | --- |
| "Leave now, it is collapsing" | 745 to 751 |
| "People inside, please leave by the way out" | 78 to 108 |
| Nothing | 33 to 62 |
| "People in the lane, stop where you are" | 0 |

About 1,100 people at the start, in a made-up pandal with a 3 m way in. "Crushed" means more than 7 people per square metre around someone for 30 seconds.

## Does the crowd move like a real one?

We check it against published measurements before trusting it.

| | Ours compared with measured |
| --- | --- |
| People through a door, 0.9 to 2.4 m wide ([Seyfried and others, 2009](https://arxiv.org/abs/physics/0702004)) | within 8% |
| Walking speed from 0.5 to 4 people per m² ([Weidmann, 1993](https://doi.org/10.3929/ethz-a-000687810)) | within 9% |

How many people listen is not known, so an announcement only counts as working if it works both when few people do as told (35%) and when many do (70%).

**What it can't do:** it does not see the real crowd, only the map and the numbers you give it. It says "safer", never "safe". It is a planning aid and does not replace police, fire officers or a crowd-safety engineer.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm test                       # the simulation's own checks
node bench/search.ts rain      # try every instruction in the rain
node bench/lab.ts door 0.9 1.6 2.4
```

## How it is built

| Folder | What it does |
| --- | --- |
| `src/sim` | The place, how people move, one run, and the search over instructions |
| `src/voice` | Hearing the announcement, working out who would do what, and speaking |
| `bench` | Scripts that produce the numbers above |

People follow the collision-free speed model: everyone heads for a goal, keeps a gap to the person in front, and never walks through anyone.

## License

[MIT](LICENSE)
