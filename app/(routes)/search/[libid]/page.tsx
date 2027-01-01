import { notFound } from "next/navigation";
import { getOwnSearch } from "@/lib/searches";

export default async function SearchResultPage({
  params,
}: {
  params: Promise<{ libid: string }>;
}) {
  const { libid } = await params;
  const search = await getOwnSearch(libid);
  if (!search) notFound();

  return (
    <main className="w-full max-w-2xl p-5">
      <h1 className="text-2xl font-semibold break-words">
        {search.searchInput}
      </h1>
      <p className="mt-4 text-gray-500">Answers are coming soon.</p>
    </main>
  );
}
