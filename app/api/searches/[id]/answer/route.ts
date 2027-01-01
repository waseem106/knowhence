import { after, NextResponse } from "next/server";
import { answerQuestion, answersAreConfigured } from "@/lib/answer";
import {
  claimUnansweredTurn,
  getOwnSearch,
  releaseTurn,
  saveAnswer,
} from "@/lib/searches";
import { toTurnData } from "@/lib/turnData";
import { getVisitor } from "@/lib/visitor";
import type { Source } from "@/model/SearchInput";

export const maxDuration = 60;
const ANSWER_TIMEOUT_MS = 50_000;

const claimErrors = {
  busy: { status: 409, error: "This answer is still being written" },
  failed: {
    status: 422,
    error: "This question couldn't be answered. Please start a new search.",
  },
};

/** Streams the answer as JSON lines: sources, text pieces, then done or error. */
export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const visitor = await getVisitor();
  const search = visitor && (await getOwnSearch((await params).id, visitor));
  if (!search) {
    return NextResponse.json({ error: "Search not found" }, { status: 404 });
  }
  if (!answersAreConfigured()) {
    return NextResponse.json(
      { error: "Answers aren't switched on yet. Please check back soon." },
      { status: 503 }
    );
  }

  const claim = await claimUnansweredTurn(search._id);
  if (claim.status === "answered") {
    // Another tab finished it first, so hand over the saved answer.
    return NextResponse.json(
      { code: "answered", turn: toTurnData(claim.turn) },
      { status: 409 }
    );
  }
  if (claim.status !== "claimed") {
    const { status, error } = claimErrors[claim.status];
    return NextResponse.json({ code: claim.status, error }, { status });
  }

  const { turn, previousTurns } = claim;
  const encoder = new TextEncoder();
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  // A visitor who leaves early closes the stream. The answer is still finished
  // and saved, so writing to a closed stream is not an error.
  const send = (event: object) =>
    writer.write(encoder.encode(JSON.stringify(event) + "\n")).catch(() => {});

  const work = (async () => {
    let answer = "";
    let sources: Source[] = [];
    try {
      const signal = AbortSignal.timeout(ANSWER_TIMEOUT_MS);
      for await (const event of answerQuestion(
        turn.question,
        previousTurns,
        signal
      )) {
        if (event.type === "sources") sources = event.sources;
        else answer += event.text;
        void send(event);
      }
      if (!answer.trim()) throw new Error("The answer was empty");
      await saveAnswer(search._id, turn._id, answer, sources);
      void send({ type: "done" });
    } catch (error) {
      console.error("Failed to answer", error);
      await releaseTurn(search._id, turn._id).catch(() => {});
      void send({
        type: "error",
        error: "The answer couldn't be finished. Please try again.",
      });
    } finally {
      void writer.close().catch(() => {});
    }
  })();
  after(() => work);

  return new Response(readable, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
