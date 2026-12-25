import { Ban, CircleCheck, CircleMinus, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { number, people } from "@/lib/format";
import { total, type Verdict } from "@/lib/words";
import type { Checked } from "@/sim/check";

const SAYS = {
  worse: { title: "Don't say this", Icon: Ban, tone: "border-before bg-[#fbeae2]", ink: "text-before" },
  same: { title: "This doesn't help", Icon: CircleMinus, tone: "border-[#c9c3b4] bg-card", ink: "text-text-dim" },
  better: { title: "Better than silence, but not safe", Icon: TriangleAlert, tone: "border-amber bg-[#fdf4e2]", ink: "text-[#8a5a08]" },
  safe: { title: "This keeps people safe", Icon: CircleCheck, tone: "border-after bg-[#e6f3ee]", ink: "text-after" },
} satisfies Record<Verdict, unknown>;

/** The answer first, then the numbers, then why. */
export function VerdictCard({ yours, silence, what, reasons, fire }: { yours: Checked; silence: Checked; what: Verdict; reasons: string[]; fire: boolean }) {
  const { title, Icon, tone, ink } = SAYS[what];
  const [mine, none] = [total(yours), total(silence)];
  return (
    <section role="status" className={cn("rounded-card border-2 p-5 sm:p-6", tone)}>
      <h2 className="flex items-center gap-3 text-2xl font-semibold sm:text-3xl">
        <Icon className={cn("size-8 shrink-0", ink)} aria-hidden /> {title}
      </h2>
      <p className="mt-3 text-lg">
        With your words, <b className="font-semibold">{people(mine)}</b> {fire ? "get caught in a crush or stay inside" : mine === 1 ? "gets caught in a crush" : "get caught in a crush"}. If nobody says anything, it is{" "}
        <b className="font-semibold">{number(none)}</b>.
      </p>
      <ul className="mt-3 space-y-2">
        {reasons.map((r) => <li key={r}>{r}</li>)}
      </ul>
      <p className="mt-4 text-[15px] text-text-dim">
        The worst of {yours.score.runs} runs. Between them: {number(yours.range[0])} to {number(yours.range[1])} people, with few or many of them listening.
      </p>
    </section>
  );
}
