import type { NextResponse } from "next/server";
import { POST as answerRoute } from "@/app/api/searches/[id]/answer/route";
import { POST as followUpRoute } from "@/app/api/searches/[id]/turns/route";
import { POST as createRoute } from "@/app/api/searchinput/route";
import { readAnswerStream, type StreamEvent } from "@/lib/readAnswerStream";
import { session } from "./session";

const post = (body?: unknown) =>
  new Request("http://localhost", {
    method: "POST",
    headers: { "x-real-ip": session.ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const withId = (id: string) => ({ params: Promise.resolve({ id }) });

/** Posts to the search API and keeps its cookies, like a browser does. */
export async function postSearch(body: unknown) {
  const res = (await createRoute(post(body))) as NextResponse;
  for (const { name, value } of res.cookies.getAll()) {
    session.cookies.set(name, value);
  }
  return res;
}

export const requestSearch = (question: string, webSearch?: boolean) =>
  postSearch({ searchInput: question, webSearch });

export async function createSearch(
  question = "What is a webhook?",
  webSearch?: boolean
) {
  return (await (await requestSearch(question, webSearch)).json())
    ._id as string;
}

export const requestAnswer = (id: string) => answerRoute(post(), withId(id));

export const requestFollowUp = (
  id: string,
  question: string,
  webSearch?: boolean
) => followUpRoute(post({ searchInput: question, webSearch }), withId(id));

export async function readEvents(res: Response) {
  const events: StreamEvent[] = [];
  for await (const event of readAnswerStream(res.body!)) events.push(event);
  return events;
}

export async function createAnsweredSearch(
  question?: string,
  webSearch?: boolean
) {
  const id = await createSearch(question, webSearch);
  await readEvents(await requestAnswer(id));
  return id;
}
