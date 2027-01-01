import { POST as answerRoute } from "@/app/api/searches/[id]/answer/route";
import { POST as followUpRoute } from "@/app/api/searches/[id]/turns/route";
import { POST as createRoute } from "@/app/api/searchinput/route";
import { readAnswerStream, type StreamEvent } from "@/lib/readAnswerStream";

const post = (body?: object) =>
  new Request("http://localhost", {
    method: "POST",
    body: body && JSON.stringify(body),
  });
const withId = (id: string) => ({ params: Promise.resolve({ id }) });

export const requestSearch = (question: string) =>
  createRoute(post({ searchInput: question }));

export async function createSearch(question = "What is a webhook?") {
  return (await (await requestSearch(question)).json())._id as string;
}

export const requestAnswer = (id: string) => answerRoute(post(), withId(id));

export const requestFollowUp = (id: string, question: string) =>
  followUpRoute(post({ searchInput: question }), withId(id));

export async function readEvents(res: Response) {
  const events: StreamEvent[] = [];
  for await (const event of readAnswerStream(res.body!)) events.push(event);
  return events;
}
