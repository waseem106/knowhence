import { beforeEach, expect, test, vi } from "vitest";
import { DELETE as deleteRoute, GET as recentRoute } from "@/app/api/searches/route";
import { countQuestionsLeft } from "@/lib/rateLimit";
import { listOwnSearches } from "@/lib/searches";
import { getVisitor } from "@/lib/visitor";
import { SearchInput } from "@/model/SearchInput";
import { fakeProviders } from "./providers";
import {
  createAnsweredSearch,
  createSearch,
  readEvents,
  requestAnswer,
  requestFollowUp,
} from "./requests";
import { signIn } from "./session";

beforeEach(() => signIn("alice"));

test("a follow-up is searched as a standalone question, with its history", async () => {
  const calls = fakeProviders({ rewrittenQuery: "who invented webhooks" });
  const id = await createAnsweredSearch();
  expect(calls.rewrites).toHaveLength(0);

  const res = await requestFollowUp(id, "Who invented them?");
  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({ question: "Who invented them?", answer: null });
  await readEvents(await requestAnswer(id));

  expect(calls.search).toEqual(["What is a webhook?", "who invented webhooks"]);
  const input = JSON.parse(calls.gemini[1].input);
  expect(input.question).toBe("Who invented them?");
  expect(input.history).toEqual([
    { question: "What is a webhook?", answer: "Hello  world ." },
  ]);
  const { turns } = (await SearchInput.findById(id))!;
  expect(turns.map((turn) => !!turn.answer)).toEqual([true, true]);
});

test("uses the question as it is when rewriting fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const calls = fakeProviders({ rewriteStatus: 500 });
  const id = await createAnsweredSearch();
  await requestFollowUp(id, "And polling?");
  expect((await readEvents(await requestAnswer(id))).map((event) => event.type)).toContain("done");
  expect(calls.search.at(-1)).toBe("And polling?");
});

test("takes one follow-up at a time, and only after an answer", async () => {
  fakeProviders();
  const id = await createSearch();
  expect((await requestFollowUp(id, "Too early")).status).toBe(409);

  await readEvents(await requestAnswer(id));
  const results = await Promise.all([
    requestFollowUp(id, "One"),
    requestFollowUp(id, "Two"),
  ]);
  expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
  expect((await SearchInput.findById(id))!.turns).toHaveLength(2);
});

test("stops at 20 questions in one search", async () => {
  fakeProviders();
  const id = await createAnsweredSearch();
  const turn = { question: "Q", answer: "A" };
  await SearchInput.updateOne({ _id: id }, { $set: { turns: Array(20).fill(turn) } });
  expect((await requestFollowUp(id, "One more")).status).toBe(409);
});

test("nobody else can add a follow-up", async () => {
  fakeProviders();
  const id = await createAnsweredSearch();
  signIn("mallory");
  expect((await requestFollowUp(id, "Hi")).status).toBe(404);
  signIn(null);
  expect((await requestFollowUp(id, "Hi")).status).toBe(404);
  expect((await SearchInput.findById(id))!.turns).toHaveLength(1);
});

test("the history lists only your own searches, most recent first", async () => {
  fakeProviders();
  const first = await createAnsweredSearch("First");
  await createAnsweredSearch("Second");
  await requestFollowUp(first, "More");
  signIn("bob");
  await createSearch("Bob's");

  signIn("alice");
  const { searches, hasMore } = await listOwnSearches(1);
  expect(searches.map(({ title, questionCount }) => [title, questionCount])).toEqual([
    ["First", 2],
    ["Second", 1],
  ]);
  expect(hasMore).toBe(false);

  signIn(null);
  expect((await listOwnSearches(1)).searches).toEqual([]);
});

test("the history is split into pages", async () => {
  await createSearch("Newest");
  const { user } = (await SearchInput.findOne())!;
  await SearchInput.insertMany(
    Array.from({ length: 20 }, (_, i) => ({ searchInput: `Old ${i}`, user }))
  );
  const [one, two, three] = await Promise.all(
    [1, 2, 3].map((page) => listOwnSearches(page))
  );
  expect([one.searches.length, one.hasMore]).toEqual([20, true]);
  expect([two.searches.length, two.hasMore]).toEqual([1, false]);
  expect([three.searches.length, three.hasMore]).toEqual([0, false]);
});

test("history search finds follow-ups and treats signs as plain text", async () => {
  fakeProviders();
  const id = await createAnsweredSearch("What is C++ (the language)?");
  await requestFollowUp(id, "Who made it?");
  await createSearch("Cats");
  signIn("bob");
  await createSearch("Bob's C++ question");

  signIn("alice");
  const find = async (query: string) =>
    (await listOwnSearches(1, query)).searches.map(({ title }) => title);
  expect(await find("c++ (THE")).toEqual(["What is C++ (the language)?"]);
  expect(await find("who made")).toEqual(["What is C++ (the language)?"]);
  expect(await find(".*")).toEqual([]);
});

test("deleting a history leaves everyone else's alone", async () => {
  await createSearch("Alice's");
  signIn("bob");
  await createSearch("Bob's");
  signIn(null);
  await createSearch("A guest's");

  signIn("alice");
  // The guest's search moves to Alice first, because it is the same browser.
  expect((await deleteRoute()).status).toBe(200);
  expect((await SearchInput.find()).map((search) => search.searchInput)).toEqual(["Bob's"]);
});

test("deleting as a new visitor deletes nothing", async () => {
  await createSearch("Alice's");
  signIn(null);
  expect((await deleteRoute()).status).toBe(200);
  expect(await SearchInput.countDocuments()).toBe(1);
});

test("counts the questions left today", async () => {
  const left = async () => (await countQuestionsLeft(await getVisitor(), "web")).left;
  expect(await left()).toBe(20);
  await createSearch();
  expect(await left()).toBe(19);
  signIn(null);
  expect(await left()).toBe(3);
  await createSearch();
  expect(await left()).toBe(2);
});

test("recent questions are the newest 7 of the signed-in user", async () => {
  const recent = async () => (await (await recentRoute()).json()).searches;
  const ids: string[] = [];
  for (let index = 1; index <= 8; index++) ids.push(await createSearch(`Question ${index}`));

  expect(await recent()).toEqual(
    ids
      .map((id, index) => ({ id, title: `Question ${index + 1}` }))
      .reverse()
      .slice(0, 7)
  );
  signIn("bob");
  expect(await recent()).toEqual([]);
});
