import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import SearchThread from "@/app/_components/SearchThread";
import { getOwnSearch } from "@/lib/searches";
import { toTurnData } from "@/lib/turnData";
import { getVisitor } from "@/lib/visitor";

export default async function SearchResultPage({
  params,
}: {
  params: Promise<{ libid: string }>;
}) {
  const { libid } = await params;
  const visitor = await getVisitor();
  const search = visitor && (await getOwnSearch(libid, visitor));
  if (!search) {
    // It may be theirs once they sign in.
    const { userId, redirectToSignIn } = await auth();
    if (!userId) return redirectToSignIn();
    notFound();
  }

  return (
    <SearchThread
      key={libid}
      searchId={libid}
      initialTurns={search.turns.map(toTurnData)}
    />
  );
}
