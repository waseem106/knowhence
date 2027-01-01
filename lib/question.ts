import { NextResponse } from "next/server";
import { z } from "zod";
import type { AnswerMode } from "@/model/SearchInput";

export const MAX_QUESTION_LENGTH = 2000;

const questionSchema = z.object({
  searchInput: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
  webSearch: z.boolean().default(true),
});

/** Reads and checks the question in a request body. */
export async function readQuestion(req: Request) {
  const body = questionSchema.safeParse(await req.json().catch(() => null));
  if (body.success) {
    const mode: AnswerMode = body.data.webSearch ? "web" : "direct";
    return { success: true as const, question: body.data.searchInput, mode };
  }
  return {
    success: false as const,
    response: NextResponse.json(
      { error: `Enter a question of up to ${MAX_QUESTION_LENGTH} characters` },
      { status: 400 }
    ),
  };
}
