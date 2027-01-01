import type { Metadata } from "next";
import Link from "next/link";
import { listOwnSearches } from "@/lib/searches";

export const metadata: Metadata = { title: "Library" };

const dateFormat = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default async function LibraryPage({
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
    <main className="mx-auto w-full max-w-3xl px-5 pb-10">
      <h1 className="mb-4 text-2xl font-semibold">Library</h1>
      {searches.length === 0 ? (
        <p className="text-gray-500">
          {page > 1 ? "There are no older searches. " : "No searches yet. "}
          <Link href="/" className="text-primary underline">
            Ask a question
          </Link>
        </p>
      ) : (
        <ul className="divide-y">
          {searches.map((search) => (
            <li key={search.id}>
              <Link
                href={`/search/${search.id}`}
                className="block rounded-lg px-2 py-3 hover:bg-accent"
              >
                <span className="line-clamp-2 font-medium break-words">
                  {search.title}
                </span>
                <span className="text-sm text-gray-500">
                  <time dateTime={search.updatedAt.toISOString()}>
                    {dateFormat.format(search.updatedAt)}
                  </time>
                  {search.questionCount > 1 &&
                    ` · ${search.questionCount} questions`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || hasMore) && (
        <nav aria-label="Pages" className="mt-6 flex justify-between text-primary">
          {page > 1 ? (
            <Link href={`/library?page=${page - 1}`}>← Newer</Link>
          ) : (
            <span />
          )}
          {hasMore && <Link href={`/library?page=${page + 1}`}>Older →</Link>}
        </nav>
      )}
    </main>
  );
}
