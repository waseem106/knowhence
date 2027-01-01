import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentDbUser } from "@/lib/currentDbUser";
import { SearchInput } from "@/model/SearchInput";

const searchSchema = z.object({
  searchInput: z.string().trim().min(1).max(2000),
});

export async function POST(req: Request) {
  const body = searchSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { error: "Enter a question of up to 2000 characters" },
      { status: 400 }
    );
  }

  try {
    const user = await getCurrentDbUser();
    if (!user) {
      return NextResponse.json({ error: "Sign in to search" }, { status: 401 });
    }

    const search = await SearchInput.create({
      searchInput: body.data.searchInput,
      user: user._id,
      turns: [{ question: body.data.searchInput }],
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
