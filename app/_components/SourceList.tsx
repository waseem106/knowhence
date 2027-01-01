import type { Source } from "@/model/SearchInput";

export default function SourceList({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <section>
      <h3 className="mb-3 font-bold">Sources</h3>
      <ol className="grid gap-3 sm:grid-cols-2">
        {sources.map((source, index) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full gap-3 rounded-2xl border bg-card/70 p-3.5 text-[0.9375rem] leading-snug hover:border-primary"
            >
              <span className="citation shrink-0" aria-hidden>
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 font-semibold">{source.title}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {new URL(source.url).hostname.replace(/^www\./, "")}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
