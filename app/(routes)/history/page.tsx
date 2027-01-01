import { Globe, MessageCircle, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import ClearHistory from "@/app/_components/ClearHistory";
import { listOwnSearches } from "@/lib/searches";

export const metadata: Metadata = { title: "History" };

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string | string[] }>;
}) {
  const params = await searchParams;
  const query = (Array.isArray(params.q) ? params.q[0] : (params.q ?? ""))
    .trim()
    .slice(0, 200);
  const requested = Number(params.page);
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested < 10_000
      ? requested
      : 1;
  const { searches, hasMore } = await listOwnSearches(page, query);
  const pageLink = (number: number) =>
    `/history?${new URLSearchParams({ ...(query && { q: query }), page: String(number) })}`;

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-5 py-8 md:px-9 md:py-12">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-extrabold tracking-tight">History</h1>
        {searches.length > 0 && !query && <ClearHistory label="Clear all" />}
      </div>
      {(searches.length > 0 || query || page > 1) && (
        <form
          action="/history"
          className="flex items-center gap-3.5 rounded-2xl border bg-card px-5 focus-within:border-primary"
        >
          <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search your history"
            aria-label="Search your history"
            maxLength={200}
            className="h-13 min-w-0 flex-1 font-medium outline-none placeholder:text-muted-foreground"
          />
        </form>
      )}
      {searches.length === 0 ? (
        <p className="text-muted-foreground">
          {query
            ? `Nothing in your history matches “${query}”. `
            : page > 1
              ? "There are no older questions. "
              : "No questions yet. "}
          <Link
            href={query ? "/history" : "/"}
            className="font-semibold text-accent-foreground underline"
          >
            {query ? "Show everything" : "Ask one"}
          </Link>
        </p>
      ) : (
        <ul className="space-y-2.5">
          {searches.map((search) => (
            <li key={search.id}>
              <Link
                href={`/search/${search.id}`}
                className="flex min-h-[4.25rem] items-center gap-4 rounded-2xl border bg-card px-4 py-3 hover:border-primary md:px-5"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  {search.usesWeb ? (
                    <Globe aria-label="Used web search" className="size-5" />
                  ) : (
                    <MessageCircle
                      aria-label="Answered without web search"
                      className="size-5"
                    />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:justify-between md:gap-6">
                  <span className="line-clamp-2 font-semibold break-words">
                    {search.title}
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {search.questionCount > 1 &&
                      `${search.questionCount} questions · `}
                    <time dateTime={search.updatedAt.toISOString()}>
                      {dateFormat.format(search.updatedAt)}
                    </time>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || hasMore) && (
        <nav
          aria-label="Pages"
          className="flex justify-between font-semibold text-accent-foreground"
        >
          {page > 1 ? (
            <Link href={pageLink(page - 1)}>← Newer</Link>
          ) : (
            <span />
          )}
          {hasMore && <Link href={pageLink(page + 1)}>Older →</Link>}
        </nav>
      )}
    </main>
  );
}
