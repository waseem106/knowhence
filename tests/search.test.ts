import { expect, test, vi } from "vitest";
import { getOwnSearch } from "@/lib/searches";
import { getVisitor } from "@/lib/visitor";
import { SearchInput } from "@/model/SearchInput";
import { User } from "@/model/User";
import { createSearch, postSearch, requestSearch } from "./requests";
import { session, signIn } from "./session";

async function openSearch(id: string) {
  const visitor = await getVisitor();
  return visitor && getOwnSearch(id, visitor);
}

test.each([
  ["not json"],
  [{}],
  [{ searchInput: "   " }],
  [{ searchInput: "a".repeat(2001) }],
  [{ searchInput: { $ne: "" } }],
])("rejects invalid input %#", async (body) => {
  signIn("alice");
  expect((await postSearch(body)).status).toBe(400);
});

test("saves a new user once, on their first search", async () => {
  signIn("alice");
  expect((await requestSearch("first")).status).toBe(201);
  expect((await requestSearch("second")).status).toBe(201);

  const users = await User.find();
  expect(users).toHaveLength(1);
  expect(users[0]).toMatchObject({
    clerkId: "alice",
    email: "alice@example.test",
    name: "Test User",
    credits: 5000,
  });
});

test("creates one user when the first requests arrive together", async () => {
  signIn("alice");
  const results = await Promise.all(["a", "b", "c", "d"].map((question) => requestSearch(question)));
  expect(results.map((res) => res.status)).toEqual([201, 201, 201, 201]);
  expect(await User.countDocuments()).toBe(1);
});

test("links a user saved before clerkId existed", async () => {
  const old = await User.create({ name: "Old", email: "old@example.test" });
  signIn("alice", "old@example.test");
  await requestSearch("hello");

  const users = await User.find();
  expect(users).toHaveLength(1);
  expect(users[0].id).toBe(old.id);
  expect(users[0]).toMatchObject({ clerkId: "alice", name: "Old" });
});

test("does not link an account through an unverified email", async () => {
  vi.spyOn(console, "error").mockImplementationOnce(() => {});
  await User.create({ name: "Victim", email: "victim@example.test" });
  signIn("mallory", "victim@example.test");
  session.verified = false;

  expect((await requestSearch("hello")).status).toBe(500);
  expect((await User.findOne())?.clerkId).toBeUndefined();
});

test("ignores owner ids sent by the browser", async () => {
  const victim = await User.create({ name: "V", email: "victim@example.test" });
  signIn("mallory");
  await postSearch({ searchInput: "hello", user: victim.id, guestId: "x" });

  const mallory = await User.findOne({ clerkId: "mallory" });
  const search = await SearchInput.findOne();
  expect(search?.user?.toString()).toBe(mallory?.id);
  expect(search?.guestId).toBeUndefined();
});

test("keeps the same question separate for two users", async () => {
  signIn("alice");
  const alice = await createSearch("same question");
  signIn("bob");
  const bob = await createSearch("same question");

  expect(bob).not.toBe(alice);
  expect(await openSearch(alice)).toBeNull();
  expect((await openSearch(bob))?.searchInput).toBe("same question");
});

test("returns nothing for bad ids and signed-out visitors", async () => {
  signIn("alice");
  const id = await createSearch();
  expect(await openSearch("not-an-id")).toBeNull();
  signIn(null);
  expect(await openSearch(id)).toBeNull();
});
