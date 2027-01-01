import { beforeEach, expect, test, vi } from "vitest";
import { streamText } from "@/lib/models";
import {
  fakeProviders,
  geminiDone,
  geminiError,
  geminiText,
  groqDone,
  groqText,
} from "./providers";

async function ask(firstTextTimeout?: number, signal = new AbortController().signal) {
  let text = "";
  let model = "";
  const stream = streamText({
    system: "Answer",
    input: "Hi",
    signal,
    firstTextTimeout,
    onModel: (name) => (model = name),
  });
  try {
    for await (const piece of stream) text += piece;
    return { text, model, error: "" };
  } catch (error) {
    return { text, model, error: (error as Error).message };
  }
}
const never = new Promise(() => {});

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "groq-test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

test("uses Gemini first and leaves Groq alone", async () => {
  const calls = fakeProviders();
  expect(await ask()).toMatchObject({ model: "Gemini", text: "Hello [1] world [2]." });
  expect(calls.groq).toHaveLength(0);
});

test.each([
  ["refuses", { geminiStatus: 503 }],
  ["reports an error before writing", { gemini: geminiError }],
  ["writes nothing", { gemini: geminiDone }],
  ["is too slow", { wait: never }],
])("Groq takes over when Gemini %s", async (_name, options) => {
  const calls = fakeProviders(options);
  expect(await ask(50)).toEqual({ model: "GPT-OSS on Groq", text: "Groq says hi.", error: "" });
  expect(calls.groq[0].messages).toEqual([
    { role: "system", content: "Answer" },
    { role: "user", content: "Hi" },
  ]);
});

test("Groq answers alone when there is no Gemini key", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  const calls = fakeProviders();
  expect((await ask()).model).toBe("GPT-OSS on Groq");
  expect(calls.gemini).toHaveLength(0);
});

test("never mixes two models in one answer", async () => {
  const calls = fakeProviders({ gemini: geminiText("Half") + geminiError });
  expect(await ask()).toEqual({
    model: "Gemini",
    text: "Half",
    error: "Gemini stopped: gateway_timeout",
  });
  expect(calls.groq).toHaveLength(0);
});

test("waits for a slow model when there is no other", async () => {
  vi.stubEnv("GROQ_API_KEY", "");
  fakeProviders({ wait: new Promise((resolve) => setTimeout(resolve, 150)) });
  expect((await ask(20)).text).toBe("Hello [1] world [2].");
});

test.each([
  ["both refuse", { geminiStatus: 503, groqStatus: 429 }, "Groq failed with status 429"],
  ["Groq breaks off", { geminiStatus: 503, groq: groqText("Half") }, "Groq closed the connection before finishing"],
  ["Groq reports an error", { geminiStatus: 503, groq: 'data: {"error":{"code":"over_capacity"}}\n\n' }, "Groq stopped: over_capacity"],
  ["Groq writes nothing", { geminiStatus: 503, groq: groqDone }, "GPT-OSS on Groq wrote nothing"],
])("fails clearly when %s", async (_name, options, error) => {
  fakeProviders(options);
  expect((await ask()).error).toBe(error);
});

test("stops at once when the whole request is cancelled", async () => {
  const calls = fakeProviders({ wait: never });
  const { error } = await ask(5000, AbortSignal.timeout(30));
  expect(error).toMatch(/timeout|abort/i);
  expect(calls.groq).toHaveLength(0);
});

test("never logs the keys", async () => {
  const log = vi.mocked(console.error);
  fakeProviders({ geminiStatus: 401, groqStatus: 401 });
  await ask();
  expect(log).toHaveBeenCalledTimes(2);
  expect(log.mock.calls.flat().map(String).join()).not.toMatch(/test-key/);
});
