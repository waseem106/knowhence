import type { TextRequest } from "@/lib/models";
import { readServerSentEvents } from "@/lib/sse";

const API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "openai/gpt-oss-120b";
/** The free plan allows 8,000 tokens a minute, including the question. */
const MAX_TOKENS = 2048;

interface StreamChunk {
  choices?: { delta?: { content?: string | null } }[];
  error?: { code?: string; type?: string };
}

/** Streams the text Groq writes. Throws if the answer is cut off. */
export async function* streamGroq({
  system,
  input,
  signal,
}: TextRequest): AsyncGenerator<string> {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: input },
      ],
      reasoning_effort: "low",
      include_reasoning: false,
      max_completion_tokens: MAX_TOKENS,
      stream: true,
    }),
    cache: "no-store",
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`Groq failed with status ${res.status}`);
  }

  for await (const data of readServerSentEvents(res.body)) {
    if (data === "[DONE]") return;
    const chunk: StreamChunk = JSON.parse(data);
    if (chunk.error) {
      throw new Error(
        `Groq stopped: ${chunk.error.code ?? chunk.error.type ?? "unknown"}`
      );
    }
    const text = chunk.choices?.[0]?.delta?.content;
    if (text) yield text;
  }
  throw new Error("Groq closed the connection before finishing");
}
