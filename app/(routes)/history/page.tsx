import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { listOwnSearches } from "@/lib/searches";

export const metadata: Metadata = { title: "History" };

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const requested = Number((await searchParams).page);
  const page =
    Number.isSafeInteger(requested) && requested > 0 && requested < 10_000
      ? requested
      : 1;
  const { searches, hasMore } = await listOwnSearches(page);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-5 py-8 md:px-9 md:py-12">
      <h1 className="text-4xl font-extrabold tracking-tight">History</h1>
      {searches.length === 0 ? (
        <p className="text-muted-foreground">
          {page > 1 ? "There are no older questions. " : "No questions yet. "}
          <Link href="/" className="font-semibold text-accent-foreground underline">
            Ask one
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
                  <Search aria-hidden className="size-5" />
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
            <Link href={`/history?page=${page - 1}`}>← Newer</Link>
          ) : (
            <span />
          )}
          {hasMore && <Link href={`/history?page=${page + 1}`}>Older →</Link>}
        </nav>
      )}
    </main>
  );
}
