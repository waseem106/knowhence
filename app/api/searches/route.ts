import { NextResponse } from "next/server";
import { deleteOwnSearches, listOwnSearches } from "@/lib/searches";

const RECENT_COUNT = 7;

/** The latest searches of the signed-in user. Empty for guests. */
export async function GET() {
  try {
    const { searches } = await listOwnSearches(1);
    return NextResponse.json({
      searches: searches
        .slice(0, RECENT_COUNT)
        .map(({ id, title }) => ({ id, title })),
    });
  } catch (error) {
    console.error("Failed to list recent searches", error);
    return NextResponse.json({ searches: [] }, { status: 500 });
  }
}

/** Deletes every search of this visitor. */
export async function DELETE() {
  try {
    await deleteOwnSearches();
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Failed to delete a history", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
