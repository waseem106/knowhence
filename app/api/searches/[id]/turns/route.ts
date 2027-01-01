import { NextResponse } from "next/server";
import { readQuestion } from "@/lib/question";
import { addTurn, getOwnSearch } from "@/lib/searches";
import { toTurnData } from "@/lib/turnData";

/** Adds a follow-up question to a search. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const body = await readQuestion(req);
  if (!body.success) return body.response;

  const search = await getOwnSearch((await params).id);
  if (!search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 });
  }

  const turn = await addTurn(search._id, body.question);
  if (!turn) {
    return NextResponse.json(
      { error: "This search can't take another question. Please start a new one." },
      { status: 409 }
    );
  }
  return NextResponse.json(toTurnData(turn), { status: 201 });
}
