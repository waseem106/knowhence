const API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
// Bigger models are often overloaded on the free tier and take 15 seconds or
// more to start. This one starts within about two. GEMINI_MODEL overrides it.
const DEFAULT_MODEL = "gemini-3.5-flash-lite";

interface StreamEvent {
  event_type?: string;
  delta?: { type?: string; text?: string };
  error?: { message?: string; code?: string };
}

/** Yields the data of each server-sent event, however the chunks are split. */
async function* readServerSentEvents(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    buffer += decoder.decode(chunk, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.startsWith("data:")) yield line.slice(5).trim();
    }
  }
}

/** Streams the text Gemini writes. Throws if the answer is cut off. */
export async function* streamText({
  system,
  input,
  signal,
}: {
  system: string;
  input: string;
  signal: AbortSignal;
}): AsyncGenerator<string> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      "x-goog-api-key": process.env.GEMINI_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      system_instruction: system,
      input,
      generation_config: { thinking_level: "low", max_output_tokens: 4096 },
      stream: true,
      // Questions are kept in our own database only.
      store: false,
    }),
    cache: "no-store",
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`Gemini failed with status ${res.status}`);
  }

  for await (const data of readServerSentEvents(res.body)) {
    if (data === "[DONE]") return;
    const event: StreamEvent = JSON.parse(data);
    if (event.event_type === "error") {
      throw new Error(`Gemini stopped: ${event.error?.code ?? "unknown"}`);
    }
    if (event.event_type === "interaction.completed") return;
    if (event.event_type === "step.delta" && event.delta?.type === "text") {
      yield event.delta.text ?? "";
    }
  }
  throw new Error("Gemini closed the connection before finishing");
}
