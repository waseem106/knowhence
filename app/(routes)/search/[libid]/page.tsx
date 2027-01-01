import { notFound } from "next/navigation";
import SearchThread from "@/app/_components/SearchThread";
import { getOwnSearch } from "@/lib/searches";
import { toTurnData } from "@/lib/turnData";

export default async function SearchResultPage({
  params,
}: {
  params: Promise<{ libid: string }>;
}) {
  const { libid } = await params;
  const search = await getOwnSearch(libid);
  if (!search) notFound();

  return (
    <SearchThread
      key={libid}
      searchId={libid}
      initialTurns={search.turns.map(toTurnData)}
    />
  );
}
