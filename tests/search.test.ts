import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

const session = vi.hoisted(() => ({
  userId: null as string | null,
  email: "",
  verified: true,
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: async () => ({ userId: session.userId }),
  currentUser: async () =>
    session.userId && {
      fullName: "Test User",
      primaryEmailAddress: {
        emailAddress: session.email,
        verification: { status: session.verified ? "verified" : "unverified" },
      },
    },
}));

import { POST } from "@/app/api/searchinput/route";
import { dbConnect } from "@/lib/dbConnect";
import { getOwnSearch } from "@/lib/searches";
import { SearchInput } from "@/model/SearchInput";
import { User } from "@/model/User";

function signIn(userId: string | null, email = `${userId}@example.test`) {
  session.userId = userId;
  session.email = email;
  session.verified = true;
}

function ask(body: unknown) {
  return POST(
    new Request("http://localhost/api/searchinput", {
      method: "POST",
      body: typeof body === "string" ? body : JSON.stringify(body),
    })
  );
}

beforeAll(async () => {
  await dbConnect();
  await User.init();
});

beforeEach(async () => {
  signIn(null);
  await User.deleteMany({});
  await SearchInput.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("rejects a search when nobody is signed in", async () => {
  const res = await ask({ searchInput: "hello" });
  expect(res.status).toBe(401);
  expect(await SearchInput.countDocuments()).toBe(0);
});

test.each([["not json"], [{}], [{ searchInput: "   " }], [{ searchInput: "a".repeat(2001) }], [{ searchInput: { $ne: "" } }]])(
  "rejects invalid input %#",
  async (body) => {
    signIn("alice");
    expect((await ask(body)).status).toBe(400);
  }
);

test("saves a new user once, on their first search", async () => {
  signIn("alice");
  expect((await ask({ searchInput: "first" })).status).toBe(201);
  expect((await ask({ searchInput: "second" })).status).toBe(201);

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
  const results = await Promise.all(
    ["a", "b", "c", "d"].map((searchInput) => ask({ searchInput }))
  );
  expect(results.map((res) => res.status)).toEqual([201, 201, 201, 201]);
  expect(await User.countDocuments()).toBe(1);
});

test("links a user saved before clerkId existed", async () => {
  const old = await User.create({ name: "Old", email: "old@example.test" });
  signIn("alice", "old@example.test");
  await ask({ searchInput: "hello" });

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

  expect((await ask({ searchInput: "hello" })).status).toBe(500);
  expect((await User.findOne())?.clerkId).toBeUndefined();
});

test("ignores a user id sent by the browser", async () => {
  const victim = await User.create({ name: "V", email: "victim@example.test" });
  signIn("mallory");
  await ask({ searchInput: "hello", user: victim.id });

  const mallory = await User.findOne({ clerkId: "mallory" });
  expect((await SearchInput.findOne())?.user.toString()).toBe(mallory?.id);
});

test("keeps the same question separate for two users", async () => {
  signIn("alice");
  const alice = await (await ask({ searchInput: "same question" })).json();
  signIn("bob");
  const bob = await (await ask({ searchInput: "same question" })).json();

  expect(bob._id).not.toBe(alice._id);
  expect(await getOwnSearch(alice._id)).toBeNull();
  expect((await getOwnSearch(bob._id))?.searchInput).toBe("same question");
});

test("returns nothing for bad ids and signed-out visitors", async () => {
  signIn("alice");
  const { _id } = await (await ask({ searchInput: "hello" })).json();
  expect(await getOwnSearch("not-an-id")).toBeNull();
  signIn(null);
  expect(await getOwnSearch(_id)).toBeNull();
});
