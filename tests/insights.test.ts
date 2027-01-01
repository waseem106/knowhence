import { beforeEach, expect, test, vi } from "vitest";
import { checkInsights, isInSource } from "@/lib/insights";
import { SearchInput } from "@/model/SearchInput";
import { fakeProviders } from "./providers";
import { createSearch, readEvents, requestAnswer, requestFollowUp } from "./requests";
import { signIn } from "./session";

const sources = [
  { title: "One", url: "https://one.test", content: "The 62-storey tower in Karachi is 300 m (984 ft) tall and cost 1,500 rupees." },
  { title: "Two", url: "https://two.test", content: "The 70-floor building rises to 984 feet. It opened in Karachi." },
];
const check = (insights: object) => checkInsights(JSON.stringify(insights), sources);

test.each([
  ["300 m (984 ft)", true],
  ["1500 rupees", true],
  ["Karachi", true],
  ["30 m", false],
  ["Lahore", false],
  ["301 m tall", false],
  ["", false],
])("checks a value against its source: %s", (value, expected) => {
  expect(isInSource(value, sources[0].content)).toBe(expected);
});

test("drops facts the source doesn't contain", () => {
  const { facts } = check({
    facts: [
      { label: "Height", value: "300 m (984 ft)", source: 1 },
      { label: "Height", value: "400 m", source: 1 },
      { label: "Floors", value: "70-floor", source: 1 },
      { label: "City", value: "Karachi", source: 9 },
      { label: "City", value: "Karachi", source: 2 },
    ],
  });
  expect(facts).toEqual([
    { label: "Height", value: "300 m (984 ft)" },
    { label: "City", value: "Karachi" },
  ]);
});

test("shows a disagreement only when two sources really differ", () => {
  const claims = (...list: [string, number][]) =>
    check({
      disagreement: { topic: "floors", claims: list.map(([value, source]) => ({ value, source })) },
    }).disagreement;
  expect(claims(["62-storey", 1], ["70-floor", 2])?.claims).toHaveLength(2);
  expect(claims(["62-storey", 1], ["80 floors", 2])).toBeNull();
  expect(claims(["62-storey", 1], ["984 ft", 1])).toBeNull();
  expect(claims(["Karachi", 1], ["karachi", 2])).toBeNull();
});

test("keeps the good parts of a partly broken reply", () => {
  const reply = '```json\n{"facts": "oops", "disagreement": 5, "nextQuestions": ["Who built it?", "Who built it?", "When?", "Why?", "How?"]}\n```';
  expect(checkInsights(reply, sources)).toEqual({
    facts: [],
    disagreement: null,
    nextQuestions: ["Who built it?", "When?", "Why?"],
  });
});

beforeEach(() => signIn("alice"));

test("saves the notes after the answer", async () => {
  const calls = fakeProviders({
    insights: JSON.stringify({
      facts: [{ label: "Fact", value: "First fact", source: 1 }],
      nextQuestions: ["What next?"],
    }),
  });
  const id = await createSearch();
  const events = await readEvents(await requestAnswer(id));
  expect(events.slice(-2).map((event) => event.type)).toEqual(["done", "insights"]);
  const { turns } = (await SearchInput.findById(id))!;
  expect(turns[0].insights).toMatchObject({ nextQuestions: ["What next?"] });
  expect(turns[0].insights?.facts).toHaveLength(1);
  expect(calls.insights).toHaveLength(1);
});

test("a failed note never breaks the answer", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  fakeProviders({ insights: "not json" });
  const id = await createSearch();
  const events = await readEvents(await requestAnswer(id));
  expect(events.at(-1)?.type).toBe("done");
  expect((await SearchInput.findById(id))!.turns[0].answer).toBeTruthy();
  expect((await requestFollowUp(id, "More?")).status).toBe(201);
});
