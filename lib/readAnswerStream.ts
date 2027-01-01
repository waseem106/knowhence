import type { AnswerEvent } from "@/lib/answer";
import type { Insights } from "@/model/SearchInput";

export type StreamEvent =
  | AnswerEvent
  | { type: "done" }
  | { type: "insights"; insights: Insights }
  | { type: "error"; error: string };

/** Reads JSON lines from a response, however the network splits them. */
export async function* readAnswerStream(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<StreamEvent> {
  const reader = body.pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>).getReader();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      buffer += value;
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) if (line) yield JSON.parse(line);
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}
