import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Compare } from "@/components/how/Compare";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { number, percent } from "@/lib/format";
import proof from "@/lib/proof.json";
import { measuredFlow, measuredSpeed } from "@/sim/lab";

export const metadata: Metadata = {
  title: "How we know",
  description: "How the simulated crowd compares with measured ones, how often words are understood, and what a simulation can't tell you.",
};

const { speed, door, people, long, understanding: { first, fresh } } = proof;
const off = (p: { ours: number; measured: number }) => Math.round((p.ours / p.measured - 1) * 100);
const worst = (all: { ours: number; measured: number }[]) => Math.max(...all.map((p) => Math.abs(off(p))));
const curve = (from: number, to: number, f: (v: number) => number) => Array.from({ length: 61 }, (_, k): [number, number] => [from + ((to - from) * k) / 60, f(from + ((to - from) * k) / 60)]);
const slowest = speed.reduce((a, b) => (Math.abs(off(b)) > Math.abs(off(a)) ? b : a));
const now = people.find((p) => p.people === 1080)!;
const enough = people.filter((p) => p.crushed === 0).at(-1)!;
const most = Math.max(...people.map((p) => p.crushed));
/** On a phone the sentence stands above its three numbers. */
const ROW = "grid grid-cols-3 sm:table-row";

export default function How() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-4xl font-semibold sm:text-5xl">How we know, and where we don&apos;t</h1>
      <p className="mt-4 max-w-2xl text-lg text-text-dim">
        Everything on this site comes from a simulation. This page shows what it was compared with, how often it reads a sentence rightly, and what it
        can&apos;t tell you.
      </p>

      <Part title="The crowd walks like a measured one">
        <p>
          Before anybody is told anything, the simulated people have to pass two experiments that were done with real ones: how fast people walk as it gets
          crowded, and how many get through a door in a second.
        </p>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Card>
            <Compare
              title="Walking speed in a crowd"
              points={speed.map(({ density, ...p }) => ({ x: density, ...p }))}
              line={curve(0.4, 4.4, measuredSpeed)}
              xs={[0, 1, 2, 3, 4, 5]}
              ys={[0, 0.5, 1, 1.5]}
              x="People per square metre"
              y="metres per second"
            />
          </Card>
          <Card>
            <Compare
              title="People through a door"
              points={door.map(({ width, ...p }) => ({ x: width, ...p }))}
              line={curve(0.7, 2.6, measuredFlow)}
              xs={[0.5, 1, 1.5, 2, 2.5, 3]}
              ys={[0, 2, 4, 6]}
              x="Width of the door in metres"
              y="people per second"
              digits={0}
            />
          </Card>
        </div>
        <p className="mt-5">
          Doors are within {worst(door)}%. Walking is within {worst(speed)}%, and the largest gap is at {slowest.density} people per square metre, where ours
          are {Math.abs(off(slowest))}% {off(slowest) < 0 ? "slower" : "faster"} than the measured ones.
        </p>
      </Part>

      <Part title="Nine times in ten, the words are read rightly">
        <p>
          A sentence goes to Sarvam together with what is happening and where each part of the crowd stands. The answer is not one action but a share for
          each, because an unclear sentence really does split a crowd. We wrote down what people should do before asking, for announcements in eleven
          languages and in Hindi with English letters.
        </p>
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card>
            <p className="text-5xl leading-none font-semibold tabular-nums">{percent(first.right / first.of)}</p>
            <p className="mt-3">
              First test: {first.announcements} announcements it had never seen. The right thing for {first.right} of {first.of} groups.
            </p>
          </Card>
          <Card>
            <p className="text-5xl leading-none font-semibold tabular-nums">{percent(fresh.right / fresh.of)}</p>
            <p className="mt-3">
              Second test: {fresh.announcements} new and harder ones. {fresh.right} of {fresh.of} groups. Most of its mistakes were in sentences that speak
              to one part of the crowd only.
            </p>
          </Card>
        </div>
        <p className="mt-5">
          One in ten is still wrong. So the page always shows what it thinks each part of the crowd will do. If that is not what you meant, a listener could
          misunderstand it too: say it more simply and try again.
        </p>
      </Part>

      <Part title="What counts, and how carefully">
        <dl className="mt-2 divide-y divide-rule rounded-card border border-rule bg-card">
          <Term name="Caught in a crush">
            More than seven people per square metre around you, for half a minute. At about seven a crowd moves people, not the other way round (Fruin, 1993).
            The half minute is our own choice, because we found no study that gives a time.
          </Term>
          <Term name="Works">
            Nobody knows how many people will listen. So every sentence is tried with few people doing what they are told (35%) and with many (70%), on two
            different crowds, and the worst of the four runs counts.
          </Term>
          <Term name="Compared with">Saying nothing, on the same crowd. A sentence is only better if fewer people are caught than in silence.</Term>
        </dl>
        <p className="mt-6">
          Would another limit change the answer? It changes the numbers, but not the order. The example pandal in the rain, with the worst run of each:
        </p>
        <div className="mt-4 rounded-card border border-rule bg-card">
          <table className="block text-left sm:table sm:w-full">
            <thead className="block sm:table-header-group">
              <tr className={ROW}>
                <th className="col-span-3 px-4 pt-3 font-medium text-text-dim sm:p-4">Counts as caught after</th>
                {long.map((l) => <th key={l.seconds} className="px-4 pb-3 font-medium text-text-dim sm:p-4 sm:text-right">{l.seconds} seconds</th>)}
              </tr>
            </thead>
            <tbody className="block tabular-nums sm:table-row-group">
              {(
                [
                  ["“Everyone leave now, the pandal may collapse!”", "leaveNow"],
                  ["“Hall: leave by the way out”", "hallOut"],
                  ["Say nothing", "nothing"],
                  ["“Lane: stop where you are”", "laneStop"],
                ] as const
              ).map(([text, key]) => (
                <tr key={key} className={`${ROW} border-t border-rule`}>
                  <th className="col-span-3 px-4 pt-3 font-normal sm:p-4">{text}</th>
                  {long.map((l) => <td key={l.seconds} className="px-4 pb-3 text-lg font-semibold sm:p-4 sm:text-right">{number(l[key])}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Part>

      <Part title="Fewer people beats any words">
        <p>
          The same pandal and the same rain, and nobody says anything. With {number(now.people)} people, {now.crushed} are caught in a crush. With{" "}
          {number(enough.people)}, nobody is. If you can stop letting people in earlier, do that first.
        </p>
        <Card className="mt-6">
          <ul className="space-y-2.5">
            {people.map((p) => (
              <li key={p.people} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4">
                <span className="text-right tabular-nums">{number(p.people)} people</span>
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={p.crushed ? "h-5 rounded-r bg-before" : "h-5 rounded-r bg-after"}
                    style={{ width: `max(4px, ${(p.crushed / most) * 84}%)` }}
                  />
                  <b className="font-semibold tabular-nums">{number(p.crushed)}</b>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-text-dim">Caught in a crush, the worst of three runs.</p>
        </Card>
      </Part>

      <Part title="What it can't tell you">
        <ul className="list-disc space-y-3 pl-5 marker:text-text-dim">
          <li>It doesn&apos;t see your crowd. It knows the measurements and the numbers of people you give it.</li>
          <li>The ground is flat, and nobody falls, carries a child or holds on to their family. Stairs and slopes make a real crush worse.</li>
          <li>It takes for granted that nine people in ten can hear the loudspeakers. Go and stand at the end of the line and listen.</li>
          <li>Words don&apos;t solve everything. In a fire, or when a gate is blocked, the best announcement can still leave many people in danger. The page says so when it happens.</li>
          <li>No organiser has used it on a real day yet. Treat it as a way to prepare, and plan with the police and the fire service.</li>
        </ul>
      </Part>

      <Part title="Where it comes from">
        <ul className="divide-y divide-rule border-y border-rule">
          <Source href="https://arxiv.org/abs/1512.05597" name="Tordeux, Chraibi and Seyfried, 2015">How the simulated people move: towards a goal, with a gap to the person in front, never through anyone.</Source>
          <Source href="https://doi.org/10.3929/ethz-a-000687810" name="Weidmann, 1993">Walking speed at each density, from 25 studies.</Source>
          <Source href="https://arxiv.org/abs/physics/0702004" name="Seyfried and others, 2009">People per second through openings of different widths.</Source>
          <Source href="https://gkstill.com/Support/crowd-flow/fruin/Fruin2.html" name="Fruin, 1993">Seven people per square metre, and why people in a crush can&apos;t breathe.</Source>
          <Source href="https://publications.iafss.org/publications/fss/3/843" name="Proulx and Sime, 1991">A practice evacuation of an underground station with a bell, with staff, and with clear announcements.</Source>
          <Source href="https://eprints.whiterose.ac.uk/173111/" name="Van der Wal and others, 2021">Announcements that make everyone move at once can slow an evacuation down. A good reason to try yours first.</Source>
        </ul>
      </Part>

      <div className="mt-14 flex flex-wrap gap-3">
        <ButtonLink href="/places/kolkata" size="lg">Try your own words</ButtonLink>
        <ButtonLink href="https://github.com/prayag-1771/ghoshna" look="outline" size="lg">Read the code</ButtonLink>
      </div>
    </div>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14 text-lg [&>p]:max-w-2xl">
      <h2 className="mb-3 text-3xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Term({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 p-5 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <dt className="font-semibold">{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Source({ href, name, children }: { href: string; name: string; children: ReactNode }) {
  return (
    <li className="grid gap-x-8 gap-y-1 py-4 sm:grid-cols-[18rem_minmax(0,1fr)]">
      <a href={href} className="w-fit font-medium underline decoration-rule underline-offset-4 hover:decoration-text">{name}</a>
      <span className="text-text-dim">{children}</span>
    </li>
  );
}
