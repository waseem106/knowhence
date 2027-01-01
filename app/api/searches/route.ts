import { NextResponse } from "next/server";
import { deleteOwnSearches } from "@/lib/searches";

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
