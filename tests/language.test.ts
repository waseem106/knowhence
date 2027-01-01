import { expect, test } from "vitest";
import { replyLanguage } from "@/lib/language";
import { fakeProviders } from "./providers";
import { createAnsweredSearch, readEvents, requestAnswer, requestFollowUp } from "./requests";

test.each(["hi", "ok thanks", "API?", "hi 👋", "“hi”"])(
  "answers a short message in English: %s",
  (question) => expect(replyLanguage(question)).toMatch(/^English/)
);

test.each([
  "Que es una API en palabras simples?",
  "What is the capital of Spain?",
  "پاکستان",
  "你好",
  "qué tal",
])("answers in the language of the question: %s", (question) =>
  expect(replyLanguage(question)).toMatch(/^The language the question/)
);

test("sends the language next to the question, for both kinds of answer", async () => {
  const calls = fakeProviders({
    results: [{ title: "Hola", url: "https://es.test", content: "Hi es un saludo." }],
  });
  const id = await createAnsweredSearch("hi", true);
  await requestFollowUp(id, "hi", false);
  await readEvents(await requestAnswer(id));

  const inputs = [...calls.gemini, ...calls.insights].map(({ input }) => JSON.parse(input));
  expect(inputs).toHaveLength(3);
  for (const input of inputs) {
    expect(Object.keys(input).at(-1)).toBe("replyIn");
    expect(input.replyIn).toMatch(/^English/);
  }
});
