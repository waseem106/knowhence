import { vi } from "vitest";

const encoder = new TextEncoder();

export const geminiText = (text: string) =>
  `event: step.delta\ndata: ${JSON.stringify({ index: 1, delta: { type: "text", text }, event_type: "step.delta" })}\n\n`;
export const geminiThought =
  'event: step.delta\ndata: {"index":0,"delta":{"type":"thought_signature","signature":"x"},"event_type":"step.delta"}\n\n';
export const geminiDone =
  'event: interaction.completed\ndata: {"interaction":{"status":"completed"},"event_type":"interaction.completed"}\n\nevent: done\ndata: [DONE]\n\n';
export const geminiError =
  'event: error\ndata: {"error":{"message":"slow","code":"gateway_timeout"},"event_type":"error"}\n\n';

export const tavilyResults = [
  { title: "Page one", url: "https://one.test/a", content: "First fact." },
  { title: "Page two", url: "https://two.test/b", content: "Second fact." },
];

export const groqText = (content: string) =>
  `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
export const groqDone = "data: [DONE]\n\n";

interface GroqCall {
  messages: { role: string; content: string }[];
}

interface GeminiCall {
  input: string;
  system_instruction: string;
  store: boolean;
}

/** Replaces fetch with fake Tavily, Gemini and Groq servers and records the calls. */
export function fakeProviders({
  results = tavilyResults as object[],
  searchStatus = 200,
  gemini = geminiThought + geminiText("Hello [1]") + geminiText(" world [2].") + geminiDone,
  geminiStatus = 200,
  groq = groqText("Groq says ") + groqText("hi.") + groqDone,
  groqStatus = 200,
  rewrittenQuery = "a standalone query",
  rewriteStatus = 200,
  insights = "{}",
  chunkSize = 1000,
  wait = Promise.resolve() as Promise<unknown>,
} = {}) {
  const calls = {
    search: [] as string[],
    gemini: [] as GeminiCall[],
    groq: [] as GroqCall[],
    rewrites: [] as GeminiCall[],
    insights: [] as GeminiCall[],
  };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    if (url.includes("tavily")) {
      calls.search.push(body.query);
      return Response.json({ results }, { status: searchStatus });
    }
    if (url.includes("groq")) {
      calls.groq.push(body);
      return new Response(groq, { status: groqStatus });
    }
    if (body.system_instruction.startsWith("You add short notes")) {
      calls.insights.push(body);
      return new Response(geminiText(insights) + geminiDone);
    }
    const isRewrite = body.system_instruction.startsWith("Rewrite");
    (isRewrite ? calls.rewrites : calls.gemini).push(body);
    if (isRewrite) {
      return new Response(geminiText(`${rewrittenQuery}\n`) + geminiDone, {
        status: rewriteStatus,
      });
    }
    // A cancelled request fails at once, like a real one.
    await Promise.race([
      wait,
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener("abort", () =>
          reject(init.signal?.reason)
        );
      }),
    ]);
    const bytes = encoder.encode(gemini);
    return new Response(
      new ReadableStream({
        start(controller) {
          for (let i = 0; i < bytes.length; i += chunkSize) {
            controller.enqueue(bytes.slice(i, i + chunkSize));
          }
          controller.close();
        },
      }),
      { status: geminiStatus }
    );
  });
  return calls;
}
