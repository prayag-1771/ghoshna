# Das Din (Ten Days)

**If the dog dies, everyone it bit gets a call.**

One stray dog can bite dozens of strangers in a day. Each of them goes to a clinic alone, or does not go at all. If that dog dies a few days later, the one person who saw it has no way to tell the others.

Das Din is a voice agent that phones every bitten person in their own language and asks three things:

1. Did you take your dose, here or anywhere else?
2. What happened to the dog?
3. Who else did it bite?

When one person says the dog died, was killed or went mad, everyone it bit is called at once. That includes people who never went to a hospital and were only named by a neighbour.

> **Status: being built, 25 to 29 December 2026**, for the Sarvam Year-End Hackathon. The table at the end lists what works today. Nothing here has called a real patient.

## The problem, as it happened this month

On 16 December 2026 one stray dog bit **39 people** in Bathinda, Punjab. It was suspected to be rabid, and it was later killed by a vehicle. A week later **18 of the 39 had not come back for their second dose**. Some of them live in other villages and in Mansa district, and health workers were being sent to look for them at home. ([The Tribune](https://www.tribuneindia.com/news/bathinda/after-dog-bite-spree-18-victims-yet-to-take-second-anti-rabies-vaccine))

Rabies is preventable when the doses are finished. The vaccine is [free at government hospitals](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2099680). What is missing is the news.

## Why ask about the dog

Health workers watch a biting dog for ten days. The [World Health Organization](https://www.who.int/ith/vaccines/rabies/en/) and India's own [rabies training module](https://rabiesfreeindia.mohfw.gov.in/resources/uploads/PageContentPdf/174419632223.pdf) (National Centre for Disease Control, page 33) both use this rule for dogs and cats. If the dog falls ill or dies in those days, the people it bit need their doses more urgently.

The national animal bite register already has a column for the answer: **"Biting Animal Status after 10 days (Dead / Alive / Not traceable)"** (same module, page 78). With a stray dog and 39 strangers, somebody has to ring 39 homes to fill it in. That is the call Das Din makes.

## What the agent will never do

- Tell anyone they are safe, or that they can skip a dose. Even if the dog is healthy on day ten, the doctor decides.
- Let a model write medical advice. Every medical sentence is a fixed line taken from the government module, recorded in advance. The model only works out what the person said.
- Treat silence as good news. No answer after three tries puts the name on a health worker's home-visit list.
- Tell one bitten person the name of another.
- Ask for money, an OTP, Aadhaar or bank details.
- Handle illness. Any sign of sickness, or a question outside the script, goes to a person.

The harder questions, with the answers we could and could not find, are in [docs/hard-questions.md](docs/hard-questions.md). They were written before the code.

## What exists already

Phone reminders for vaccine doses are not new and we do not claim them.

- In a randomised trial in Patiala, calls raised the share of people who kept to their doses [from 53.5% to 70%](https://pmc.ncbi.nlm.nih.gov/articles/PMC11315113/). In a Puducherry health centre completion went [from 60.2% to 70.4%](https://ijmr.org.in/telephonic-reminders-for-improving-anti-rabies-vaccination-completion-at-a-rural-primary-health-centre-a-quality-improvement-initiative/). **Those calls were made by people, not by a machine.**
- The government's [ZooWIN portal](https://efi.org.in/journal/index.php/JEFI/article/download/554/308/3009) tracks doses, lists follow-up reminders among its aims, and is being piloted in five states and territories. Punjab is not one of them.
- The rabies helpline 15400 takes incoming calls and [serves the same five](https://rabiesfreeindia.mohfw.gov.in/faq).
- A trial of [automated Tamil voice reminders](https://trial.medpath.com/clinical-trial/cc75e2d597c3f1ff/automated-voice-reminders-anti-rabies-vaccine) is registered, with no results yet.
- In Kerala, health and animal teams [follow biting dogs by hand](https://pmc.ncbi.nlm.nih.gov/articles/PMC13629920/) in a trial.

What we add: the call asks about the dog, carries the answer to strangers bitten by the same dog, and finds people who are on no list.

## What works today

| Part | State |
| --- | --- |
| Problem, sources, hard questions | done |
| Understanding spoken answers about the dog | first test done, being improved |
| Fixed lines and recordings | next |
| The call, the chain call, the clinic board | next |
| Calls to real phone numbers | **not switched on** (a number needs an identity check, and a health department has to approve the calls) |

## Licence

MIT. Made by [prayag-1771](https://github.com/prayag-1771).
