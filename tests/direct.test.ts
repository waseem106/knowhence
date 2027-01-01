import { expect, test, vi } from "vitest";
import { countQuestionsLeft, DAILY_LIMITS } from "@/lib/rateLimit";
import { listOwnSearches } from "@/lib/searches";
import { getVisitor } from "@/lib/visitor";
import { RateLimit } from "@/model/RateLimit";
import { SearchInput } from "@/model/SearchInput";
import { fakeProviders, geminiDone, geminiText } from "./providers";
import {
  createAnsweredSearch,
  createSearch,
  postSearch,
  readEvents,
  requestAnswer,
  requestFollowUp,
  requestSearch,
} from "./requests";
import { session, signIn } from "./session";

const direct = { gemini: geminiText("A closure ") + geminiText("remembers.") + geminiDone };
const turnsOf = async (id: string) => (await SearchInput.findById(id))!.turns;

test("answers directly without searching or adding notes", async () => {
  const calls = fakeProviders(direct);
  const id = await createSearch("What is a closure?", false);
  const events = await readEvents(await requestAnswer(id));

  expect(events.map((event) => event.type)).toEqual(["model", "text", "text", "done"]);
  expect(calls.search).toHaveLength(0);
  expect(calls.insights).toHaveLength(0);
  expect((await turnsOf(id))[0]).toMatchObject({
    mode: "direct",
    model: "Gemini",
    answer: "A closure remembers.",
  });
  expect((await turnsOf(id))[0].sources).toHaveLength(0);
});

test("a direct follow-up knows the conversation, without a rewrite", async () => {
  const calls = fakeProviders(direct);
  const id = await createAnsweredSearch("What is a closure?", false);
  await requestFollowUp(id, "Show an example", false);
  await readEvents(await requestAnswer(id));
  expect(calls.rewrites).toHaveLength(0);
  expect(JSON.parse(calls.gemini[1].input)).toMatchObject({
    history: [{ question: "What is a closure?", answer: "A closure remembers." }],
    question: "Show an example",
  });
});

test("the same question can be asked again with web search", async () => {
  const calls = fakeProviders();
  const id = await createAnsweredSearch("What is a closure?", false);
  expect((await requestFollowUp(id, "What is a closure?", true)).status).toBe(201);
  await readEvents(await requestAnswer(id));
  expect(calls.search).toHaveLength(1);
  const turns = await turnsOf(id);
  expect(turns.map((turn) => [turn.mode, turn.sources.length])).toEqual([["direct", 0], ["web", 2]]);
});

test("searches the web unless asked not to", async () => {
  const id = await createSearch();
  expect((await turnsOf(id))[0].mode).toBe("web");
  expect((await postSearch({ searchInput: "Hi", webSearch: "no" })).status).toBe(400);
});

test("direct answers work without a Tavily key, web answers don't", async () => {
  vi.stubEnv("TAVILY_API_KEY", "");
  fakeProviders(direct);
  expect((await requestAnswer(await createSearch("Hi", false))).status).toBe(200);
  expect((await requestAnswer(await createSearch("Hi", true))).status).toBe(503);
});

test("names Groq when it wrote the answer", async () => {
  vi.stubEnv("GROQ_API_KEY", "groq-test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fakeProviders({ geminiStatus: 503 });
  const id = await createAnsweredSearch("Hi", false);
  expect((await turnsOf(id))[0]).toMatchObject({ model: "GPT-OSS on Groq", answer: "Groq says hi." });
});

test("the two limits are counted separately", async () => {
  const ask = async (times: number, webSearch: boolean) => {
    const statuses: number[] = [];
    for (let i = 0; i < times; i++) statuses.push((await requestSearch("Hi", webSearch)).status);
    return statuses.filter((status) => status === 201).length;
  };
  expect(await ask(5, true)).toBe(DAILY_LIMITS.web.guest);
  expect(await ask(12, false)).toBe(DAILY_LIMITS.direct.guest);

  const visitor = await getVisitor();
  expect(await countQuestionsLeft(visitor, "web")).toEqual({ left: 0, limit: 3 });
  expect(await countQuestionsLeft(visitor, "direct")).toEqual({ left: 0, limit: 10 });
  const refused = await (await requestSearch("Hi", true)).json();
  expect(refused.error).toContain("Turn off web search");
});

test("direct questions sent at the same moment can't pass the limit", async () => {
  await createSearch("Hi", false);
  const results = await Promise.all(Array.from({ length: 15 }, () => requestSearch("Hi", false)));
  expect(results.filter((res) => res.status === 201)).toHaveLength(9);
});

test("clearing cookies doesn't get past the direct network limit", async () => {
  let accepted = 0;
  for (let i = 0; i < 35; i++) {
    session.cookies.clear();
    accepted += (await requestSearch("Hi", false)).status === 201 ? 1 : 0;
  }
  expect(accepted).toBe(DAILY_LIMITS.direct.network);
});

test("keeps counting web searches under the names used before", async () => {
  await createSearch("Hi", true);
  await createSearch("Hi", false);
  const names = (await RateLimit.find()).map((limit) => limit._id.split(":")[0]).sort();
  expect(names).toEqual(["all-guests", "direct-all-guests", "direct-guest", "direct-network", "guest", "network"]);
});

test("history shows which conversations used the web", async () => {
  signIn("alice");
  await createSearch("Direct", false);
  await createSearch("Web", true);
  const user = (await SearchInput.findOne())!.user;
  await SearchInput.collection.insertOne({
    searchInput: "Old",
    user,
    turns: [{ question: "Old" }],
    updatedAt: new Date(0),
  } as never);
  const { searches } = await listOwnSearches(1);
  expect(searches.map(({ title, usesWeb }) => [title, usesWeb])).toEqual([["Web", true], ["Direct", false], ["Old", true]]);
});
