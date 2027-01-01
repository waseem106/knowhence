import { Check } from "lucide-react";
import type { Insights, Source } from "@/model/SearchInput";

export function QuickFacts({ facts }: { facts: Insights["facts"] }) {
  if (facts.length === 0) return null;
  return (
    <section className="rounded-2xl border bg-card p-5">
      <h3 className="mb-4 text-lg font-bold tracking-tight">Quick facts</h3>
      <dl className="space-y-3.5">
        {facts.map(({ label, value }) => (
          <div key={label + value} className="flex gap-3">
            <Check
              aria-hidden
              className="mt-0.5 size-5 shrink-0 text-accent-foreground"
            />
            <div className="min-w-0">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="leading-snug font-semibold break-words">{value}</dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Disagreement({
  disagreement,
  sources,
}: {
  disagreement: NonNullable<Insights["disagreement"]>;
  sources: Source[];
}) {
  return (
    <section className="rounded-2xl bg-accent p-5">
      <h3 className="font-bold">Sources disagree on {disagreement.topic}</h3>
      <ul className="mt-3 flex flex-wrap gap-x-10 gap-y-4">
        {disagreement.claims.map(({ value, source }) => (
          <li key={source} className="min-w-0">
            <p className="text-xl font-extrabold tracking-tight text-accent-foreground md:text-2xl">
              {value}
            </p>
            <p className="text-sm font-medium break-all">
              {new URL(sources[source - 1].url).hostname.replace(/^www\./, "")}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function NextQuestions({
  questions,
  onAsk,
}: {
  questions: string[];
  onAsk: (question: string) => void;
}) {
  if (questions.length === 0) return null;
  return (
    <section className="lg:col-span-2">
      <h3 className="mb-3 font-bold">Ask next</h3>
      <ul className="flex flex-wrap gap-2.5">
        {questions.map((question) => (
          <li key={question}>
            <button
              type="button"
              onClick={() => onAsk(question)}
              className="min-h-11 rounded-3xl border bg-card px-4 py-2 text-left text-[0.9375rem] font-semibold hover:border-primary"
            >
              {question}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
