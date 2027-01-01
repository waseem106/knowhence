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

/** Replaces fetch with fake Tavily and Gemini servers and records the calls. */
export function fakeProviders({
  results = tavilyResults as object[],
  searchStatus = 200,
  gemini = geminiThought + geminiText("Hello [1]") + geminiText(" world [2].") + geminiDone,
  geminiStatus = 200,
  chunkSize = 1000,
  wait = Promise.resolve() as Promise<unknown>,
} = {}) {
  const calls = { search: [] as string[], gemini: [] as { input: string; system_instruction: string; store: boolean }[] };
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    if (url.includes("tavily")) {
      calls.search.push(body.query);
      return Response.json({ results }, { status: searchStatus });
    }
    calls.gemini.push(body);
    await wait;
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
