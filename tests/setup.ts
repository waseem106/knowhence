import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";

vi.mock("@clerk/nextjs/server", async () =>
  (await import("./session")).clerkServerMock
);
vi.mock("next/headers", async () => (await import("./session")).headersMock);
vi.mock("next/server", async (original) => ({
  ...(await original<typeof import("next/server")>()),
  after: (await import("./session")).after,
}));

beforeAll(async () => {
  const { dbConnect } = await import("@/lib/dbConnect");
  const { User } = await import("@/model/User");
  await dbConnect();
  await User.init();
});

beforeEach(async () => {
  const { resetSession } = await import("./session");
  resetSession();
  const collections = await mongoose.connection.db!.collections();
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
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
