import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Hero } from "@/components/home/Hero";
import { Languages } from "@/components/home/Languages";
import { Measure } from "@/components/home/Measure";
import { Reading } from "@/components/home/Reading";
import { Tried } from "@/components/home/Tried";
import { ButtonLink } from "@/components/ui/Button";
import shown from "@/lib/shown.json";
import { FINE } from "@/sim/room";

const results = shown.tried.map((t) => t[1] as number);
const silence = shown.tried.find((t) => t[0] === "nothing")![1] as number;
const safe = results.filter((n) => n <= FINE).length;
const worse = results.filter((n) => n > silence).length;

export default function Home() {
  return (
    <>
      <Hero />

      <section className="mx-auto grid max-w-7xl gap-x-16 gap-y-8 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">A few words can start the rush, or stop it</h2>
          <p className="mt-4 max-w-md text-lg text-text-dim">
            Whoever holds the microphone has seconds to choose them, and no chance to try them first.
          </p>
        </div>
        <ul className="divide-y divide-rule border-y border-rule">
          <Fact where="Kolkata, October 2026" source="https://ianslive.in/initial-probe-suggests-combination-of-sudden-rains-misleading-information-and-severe-lapses-in-crowd-management-led-to-kolkata-puja-pandal-stampede--20261018120751" from="IANS">
            Heavy rain began at a Puja pandal. Police say an announcement then told everyone to get out at once because the pandal might collapse, and
            that it set off the rush in which 19 people died. The inquiry goes on.
          </Fact>
          <Fact where="Mumbai, September 2017" source="https://www.thequint.com/news/western-railway-gives-clean-chit-to-authorities-for-elphinstone-tragedy" from="The Quint">
            On a crowded station bridge, “phool”, flower, was heard as “pul”, bridge. People thought the bridge was falling. 23 died.
          </Fact>
          <Fact where="Newcastle, a study from 1991" source="https://publications.iafss.org/publications/fss/3/843" from="Proulx and Sime">
            The good news, from a practice evacuation of an underground station. With only a bell, people took more than eight minutes to start moving. Told
            clearly where to go, they needed about one.
          </Fact>
        </ul>
      </section>

      <section className="border-y border-rule bg-card">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-12 max-w-3xl">
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">It works out what people would do</h2>
            <p className="mt-4 text-lg text-text-dim">
              You say or type the sentence in any of eleven languages. Sarvam then answers one question for each part of the crowd: after hearing this,
              what do you do? Here the way in turns back while part of the lane still pushes forward, and they meet at the gate.
            </p>
          </div>
          <Reading />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mb-8 max-w-3xl">
          <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">Then it tries every other thing you could say</h2>
          <p className="mt-4 text-lg text-text-dim">
            {results.length} announcements on the same crowd in the rain, each one run four times. {safe} keep almost everyone safe. {worse} are worse than
            silence, and that includes politely asking the hall to leave by the way out.
          </p>
        </div>
        <Tried />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-24">
        <div className="grid items-center gap-x-16 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">And gives you the one that works, ready to play</h2>
            <p className="mt-4 text-lg text-text-dim">
              Short, calm, and it says what to do instead of what to fear. Every line was checked by translating it back, and for words that could be
              heard as danger.
            </p>
          </div>
          <Languages />
        </div>
      </section>

      <section className="graph-dark text-bone">
        <div className="mx-auto grid max-w-7xl items-center gap-x-16 gap-y-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">Your place, from nine measurements</h2>
            <p className="mt-4 max-w-lg text-lg text-bone-dim">
              Measure it the day before. After that you have a printed sheet for the microphone, and one large button for each thing
              that can happen.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-4">
              <ButtonLink href="/places/new" look="accent" size="lg">Add your place</ButtonLink>
              <Link href="/places/kolkata/desk" className="flex h-11 items-center gap-2 underline decoration-ink-600 underline-offset-6 hover:decoration-bone">
                See what is on the desk that day <ArrowRight className="size-4.5" />
              </Link>
            </div>
          </div>
          <div className="rounded-card bg-card p-4 text-text sm:p-7">
            <Measure />
          </div>
        </div>
      </section>
    </>
  );
}

function Fact({ where, source, from, children }: { where: string; source: string; from: string; children: ReactNode }) {
  return (
    <li className="grid gap-x-8 gap-y-1.5 py-6 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <h3 className="text-lg leading-snug font-semibold">{where}</h3>
      <p className="text-lg">
        {children}{" "}
        <a href={source} className="whitespace-nowrap text-text-dim underline decoration-rule underline-offset-4 hover:decoration-text">{from}</a>
      </p>
    </li>
  );
}
