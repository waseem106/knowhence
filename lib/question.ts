import { NextResponse } from "next/server";
import { z } from "zod";

export const MAX_QUESTION_LENGTH = 2000;

const questionSchema = z.object({
  searchInput: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
});

/** Reads and checks the question in a request body. */
export async function readQuestion(req: Request) {
  const body = questionSchema.safeParse(await req.json().catch(() => null));
  if (body.success) {
    return { success: true as const, question: body.data.searchInput };
  }
  return {
    success: false as const,
    response: NextResponse.json(
      { error: `Enter a question of up to ${MAX_QUESTION_LENGTH} characters` },
      { status: 400 }
    ),
  };
}
