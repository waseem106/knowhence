import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";

vi.mock("@clerk/nextjs/server", async () =>
  (await import("./session")).clerkServerMock
);
const background = vi.hoisted(() => [] as Promise<unknown>[]);
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (work: () => Promise<unknown>) => background.push(work()),
}));

import { POST as answerRoute } from "@/app/api/searches/[id]/answer/route";
import { POST as createRoute } from "@/app/api/searchinput/route";
import { dbConnect } from "@/lib/dbConnect";
import { readAnswerStream, type StreamEvent } from "@/lib/readAnswerStream";
import { SearchInput } from "@/model/SearchInput";
import { User } from "@/model/User";
import { fakeProviders, geminiDone, geminiError, geminiText } from "./providers";
import { signIn } from "./session";

async function createSearch(question = "What is a webhook?") {
  const res = await createRoute(
    new Request("http://localhost/api/searchinput", {
      method: "POST",
      body: JSON.stringify({ searchInput: question }),
    })
  );
  return (await res.json())._id as string;
}

function requestAnswer(id: string) {
  return answerRoute(new Request("http://localhost", { method: "POST" }), {
    params: Promise.resolve({ id }),
  });
}

async function readEvents(res: Response) {
  const events: StreamEvent[] = [];
  for await (const event of readAnswerStream(res.body!)) events.push(event);
  return events;
}

const lastTurn = async (id: string) =>
  (await SearchInput.findById(id))!.turns.at(-1)!;

beforeAll(async () => {
  await dbConnect();
  await User.init();
});

beforeEach(async () => {
  background.length = 0;
  signIn("alice");
  await User.deleteMany({});
  await SearchInput.deleteMany({});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test.each([1000, 7, 1])(
  "streams sources then text, and saves them (chunks of %i bytes)",
  async (chunkSize) => {
    const calls = fakeProviders({
      chunkSize,
      gemini: geminiText("Héllo ✓ [1]") + geminiText(" world [2].") + geminiDone,
    });
    const id = await createSearch();
    const events = await readEvents(await requestAnswer(id));

    expect(events.map((event) => event.type)).toEqual(["sources", "text", "text", "done"]);
    const turn = await lastTurn(id);
    expect(turn.answer).toBe("Héllo ✓ [1] world [2].");
    expect(turn.sources.map((source) => source.url)).toEqual(["https://one.test/a", "https://two.test/b"]);
    expect(calls.search).toEqual(["What is a webhook?"]);
    expect(calls.gemini[0].store).toBe(false);
    expect(JSON.parse(calls.gemini[0].input).sources[1]).toMatchObject({ number: 2, title: "Page two" });
  }
);

test("drops sources that aren't web pages, and duplicates", async () => {
  fakeProviders({
    results: [
      { title: "Bad", url: "javascript:alert(1)", content: "x" },
      { title: "Good", url: "https://good.test/", content: "x" },
      { title: "Good again", url: "https://good.test/", content: "x" },
      { title: " ", url: "https://untitled.test/page", content: "x" },
    ],
  });
  const id = await createSearch();
  await readEvents(await requestAnswer(id));
  expect((await lastTurn(id)).sources.map((source) => source.title)).toEqual(["Good", "untitled.test"]);
});

test("says so without calling Gemini when the web has no results", async () => {
  const calls = fakeProviders({ results: [] });
  const id = await createSearch();
  await readEvents(await requestAnswer(id));
  expect((await lastTurn(id)).answer).toContain("couldn't find");
  expect(calls.gemini).toHaveLength(0);
});

test("generates an answer once when two tabs ask together", async () => {
  const calls = fakeProviders();
  const id = await createSearch();
  const responses = await Promise.all([requestAnswer(id), requestAnswer(id)]);
  expect(responses.map((res) => res.status).sort()).toEqual([200, 409]);
  await readEvents(responses.find((res) => res.status === 200)!);
  expect(calls.gemini).toHaveLength(1);

  const again = await requestAnswer(id);
  expect(again.status).toBe(409);
  expect((await again.json()).code).toBe("answered");
});

test("finishes and saves the answer when the visitor leaves", async () => {
  let release = () => {};
  fakeProviders({ wait: new Promise<void>((resolve) => (release = resolve)) });
  const id = await createSearch();
  const res = await requestAnswer(id);
  await res.body!.cancel();
  release();
  await Promise.all(background);
  expect((await lastTurn(id)).answer).toBe("Hello [1] world [2].");
});

test.each([
  ["the web search fails", { searchStatus: 500 }],
  ["Gemini refuses the request", { geminiStatus: 429 }],
  ["Gemini reports an error halfway", { gemini: geminiText("Half") + geminiError }],
  ["Gemini disconnects halfway", { gemini: geminiText("Half") }],
  ["Gemini writes nothing", { gemini: geminiDone }],
])("reports an error and allows a retry when %s", async (_name, options) => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  fakeProviders(options);
  const id = await createSearch();
  const events = await readEvents(await requestAnswer(id));
  expect(events.at(-1)?.type).toBe("error");
  expect(JSON.stringify(log.mock.calls)).not.toContain("test-key");
  expect((await lastTurn(id)).answer).toBeUndefined();

  fakeProviders();
  await readEvents(await requestAnswer(id));
  expect((await lastTurn(id)).answer).toBe("Hello [1] world [2].");
});

test("stops retrying a question after three failures", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const calls = fakeProviders({ searchStatus: 500 });
  const id = await createSearch();
  for (let i = 0; i < 3; i++) await readEvents(await requestAnswer(id));
  const res = await requestAnswer(id);
  expect(res.status).toBe(422);
  expect(calls.search).toHaveLength(3);
});

test("only the owner can request an answer", async () => {
  const calls = fakeProviders();
  const id = await createSearch();
  signIn("mallory");
  expect((await requestAnswer(id)).status).toBe(404);
  signIn(null);
  expect((await requestAnswer(id)).status).toBe(404);
  expect(calls.search).toHaveLength(0);
});

test("explains when the keys are missing, without using an attempt", async () => {
  vi.stubEnv("TAVILY_API_KEY", "");
  const id = await createSearch();
  expect((await requestAnswer(id)).status).toBe(503);
  expect((await lastTurn(id)).attempts).toBe(0);
});

test("answers a search saved before answers existed", async () => {
  fakeProviders();
  const user = await User.findOneAndUpdate(
    { email: "alice@example.test" },
    { clerkId: "alice" },
    { upsert: true, returnDocument: "after" }
  );
  const { insertedId } = await SearchInput.collection.insertOne({
    searchInput: "Old question",
    user: user!._id,
  } as never);
  await readEvents(await requestAnswer(insertedId.toString()));
  expect(await lastTurn(insertedId.toString())).toMatchObject({
    question: "Old question",
    answer: "Hello [1] world [2].",
  });
});
