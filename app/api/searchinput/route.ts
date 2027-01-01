import { NextResponse } from "next/server";
import { readQuestion } from "@/lib/question";
import { chargeQuestion } from "@/lib/rateLimit";
import { createGuest, getVisitor, ownerOf, rememberGuest } from "@/lib/visitor";
import { SearchInput } from "@/model/SearchInput";

/** Starts a new search. The answer is requested separately. */
export async function POST(req: Request) {
  const body = await readQuestion(req);
  if (!body.success) return body.response;

  try {
    const visitor = (await getVisitor()) ?? (await createGuest());
    const refusal = await chargeQuestion(visitor, body.mode, req);
    if (refusal) return refusal;

    const search = await SearchInput.create({
      searchInput: body.question,
      ...ownerOf(visitor),
      turns: [{ question: body.question, mode: body.mode }],
    });
    const res = NextResponse.json({ _id: search._id }, { status: 201 });
    rememberGuest(res, visitor);
    return res;
  } catch (error) {
    console.error("Failed to save search", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
