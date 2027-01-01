import { notFound } from "next/navigation";
import TurnView from "@/app/_components/TurnView";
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
    <main className="mx-auto w-full max-w-3xl space-y-10 px-5 pb-10">
      {search.turns.map((turn) => (
        <TurnView
          key={turn._id.toString()}
          searchId={libid}
          turn={toTurnData(turn)}
        />
      ))}
    </main>
  );
}
