import { NextResponse } from "next/server";
import { readQuestion } from "@/lib/question";
import { chargeQuestion } from "@/lib/rateLimit";
import { addTurn, canAddTurn, getOwnSearch } from "@/lib/searches";
import { toTurnData } from "@/lib/turnData";
import { getVisitor } from "@/lib/visitor";

/** Adds a follow-up question to a search. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const body = await readQuestion(req);
  if (!body.success) return body.response;

  const visitor = await getVisitor();
  const search = visitor && (await getOwnSearch((await params).id, visitor));
  if (!search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 });
  }

  // Checked first, so a question that can't be added isn't counted.
  if (canAddTurn(search)) {
    const refusal = await chargeQuestion(visitor, body.mode, req);
    if (refusal) return refusal;
    const turn = await addTurn(search._id, body.question, body.mode);
    if (turn) return NextResponse.json(toTurnData(turn), { status: 201 });
  }
  return NextResponse.json(
    { error: "This search can't take another question. Please start a new one." },
    { status: 409 }
  );
}
