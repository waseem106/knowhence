import type { Source } from "@/model/SearchInput";

export default function SourceList({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  return (
    <section aria-label="Sources">
      <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {sources.map((source, index) => (
          <li key={source.url}>
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full gap-2 rounded-lg border p-3 text-sm hover:bg-accent"
            >
              <span className="citation shrink-0" aria-hidden>
                {index + 1}
              </span>
              <span className="min-w-0">
                <span className="line-clamp-2 font-medium">{source.title}</span>
                <span className="block truncate text-xs text-gray-500">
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
