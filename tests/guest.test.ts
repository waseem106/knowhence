import { expect, test, vi } from "vitest";
import { DAILY_LIMITS, networkOf } from "@/lib/rateLimit";
import { listOwnSearches } from "@/lib/searches";
import { RateLimit } from "@/model/RateLimit";
import { SearchInput } from "@/model/SearchInput";
import { User } from "@/model/User";
import { fakeProviders } from "./providers";
import {
  createAnsweredSearch,
  createSearch,
  readEvents,
  requestAnswer,
  requestFollowUp,
  requestSearch,
} from "./requests";
import { session, signIn } from "./session";

const askTimes = async (times: number) => {
  const statuses: number[] = [];
  for (let i = 0; i < times; i++) {
    statuses.push((await requestSearch(`Question ${i}`)).status);
  }
  return statuses;
};
const forgetCookies = () => session.cookies.clear();

test("a guest can search, get an answer and ask a follow-up", async () => {
  fakeProviders();
  const id = await createAnsweredSearch();
  expect((await requestFollowUp(id, "And then?")).status).toBe(201);
  expect((await readEvents(await requestAnswer(id))).map((event) => event.type)).toContain("done");
  expect(await User.countDocuments()).toBe(0);
});

test("the guest cookie can't be read by scripts", async () => {
  const cookie = (await requestSearch("Hi")).headers.get("set-cookie");
  expect(cookie).toMatch(/guest_id=[\da-f-]{36};/);
  expect(cookie).toMatch(/HttpOnly/i);
  expect(cookie).toMatch(/SameSite=lax/i);
});

test("a guest gets three questions a day, follow-ups included", async () => {
  fakeProviders();
  const id = await createAnsweredSearch();
  await requestFollowUp(id, "Two");
  await readEvents(await requestAnswer(id));
  expect((await requestSearch("Three")).status).toBe(201);

  const refused = await requestSearch("Four");
  expect(refused.status).toBe(429);
  expect((await refused.json()).code).toBe("guest_limit");
  expect(Number(refused.headers.get("Retry-After"))).toBeGreaterThan(0);
  expect((await requestFollowUp(id, "Four")).status).toBe(429);
  expect(await SearchInput.countDocuments()).toBe(2);
});

test("questions sent at the same moment can't pass the limit", async () => {
  await createSearch();
  const results = await Promise.all(Array.from({ length: 8 }, () => requestSearch("Hi")));
  expect(results.filter((res) => res.status === 201)).toHaveLength(2);
});

test("clearing cookies doesn't get past the network limit", async () => {
  let accepted = 0;
  for (let i = 0; i < 15; i++) {
    forgetCookies();
    accepted += (await requestSearch("Hi")).status === 201 ? 1 : 0;
  }
  expect(accepted).toBe(DAILY_LIMITS.web.network);

  session.ip = "198.51.100.7";
  forgetCookies();
  expect((await requestSearch("Hi")).status).toBe(201);
});

test("all guests together can't use up the search plan", async () => {
  let accepted = 0;
  for (let i = 0; i < 30; i++) {
    forgetCookies();
    session.ip = `198.51.100.${i}`;
    accepted += (await requestSearch("Hi")).status === 201 ? 1 : 0;
  }
  expect(accepted).toBe(DAILY_LIMITS.web.allGuests);

  signIn("alice");
  expect((await requestSearch("Hi")).status).toBe(201);
});

test("signed-in users have their own, higher limit", async () => {
  signIn("alice");
  const statuses = await askTimes(DAILY_LIMITS.web.user + 1);
  expect(statuses.filter((status) => status === 201)).toHaveLength(DAILY_LIMITS.web.user);
  expect(statuses.at(-1)).toBe(429);
  signIn("bob");
  expect((await requestSearch("Hi")).status).toBe(201);
});

test("the limit starts again the next day", async () => {
  expect(await askTimes(4)).toEqual([201, 201, 201, 429]);
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 24 * 60 * 60 * 1000 });
  expect((await requestSearch("Tomorrow")).status).toBe(201);
  vi.useRealTimers();
});

test("a question that can't be added isn't counted", async () => {
  const id = await createSearch();
  for (let i = 0; i < 5; i++) await requestFollowUp(id, "Too early");
  expect(await askTimes(2)).toEqual([201, 201]);
});

test("guests can't open each other's searches", async () => {
  const calls = fakeProviders();
  const id = await createSearch();
  forgetCookies();
  expect((await requestAnswer(id)).status).toBe(404);
  await createSearch("Mine");
  expect((await requestAnswer(id)).status).toBe(404);
  session.cookies.set("guest_id", "undefined");
  expect((await requestAnswer(id)).status).toBe(404);
  expect(calls.search).toHaveLength(0);
});

test("a guest's searches move to their history when they sign up", async () => {
  fakeProviders();
  const id = await createAnsweredSearch("Asked as a guest");
  expect((await listOwnSearches(1)).searches).toEqual([]);

  signIn("alice");
  expect((await listOwnSearches(1)).searches.map(({ title }) => title)).toEqual(["Asked as a guest"]);
  expect((await requestFollowUp(id, "More")).status).toBe(201);

  signIn(null);
  expect((await requestAnswer(id)).status).toBe(404);
});

test("stores no IP addresses", async () => {
  await createSearch();
  const keys = (await RateLimit.find()).map((limit) => limit._id);
  expect(keys).toHaveLength(3);
  expect(keys.join()).not.toContain("203.0.113");
});

test.each([
  ["203.0.113.1", "203.0.113.1"],
  ["::ffff:203.0.113.1", "203.0.113.1"],
  ["2001:db8:1:2:aaaa::1", "2001:db8:1:2"],
  ["2001:db8:1:2:bbbb:cccc:dddd:eeee", "2001:db8:1:2"],
  ["2001:db8::1", "2001:db8:0:0"],
  ["::1", "0:0:0:0"],
])("groups %s as network %s", (ip, network) => {
  expect(networkOf(ip)).toBe(network);
});
