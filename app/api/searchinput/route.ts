import { NextResponse } from "next/server";
import { getCurrentDbUser } from "@/lib/currentDbUser";
import { readQuestion } from "@/lib/question";
import { SearchInput } from "@/model/SearchInput";

/** Starts a new search. The answer is requested separately. */
export async function POST(req: Request) {
  const body = await readQuestion(req);
  if (!body.success) return body.response;

  try {
    const user = await getCurrentDbUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to search" }, { status: 401 });
    }

    const search = await SearchInput.create({
      searchInput: body.question,
      user: user._id,
      turns: [{ question: body.question }],
    });
    return NextResponse.json({ _id: search._id }, { status: 201 });
  } catch (error) {
    console.error("Failed to save search", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
