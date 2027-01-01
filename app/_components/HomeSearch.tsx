"use client";
import { useUser } from "@clerk/nextjs";
import { ArrowUpRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import {
  DocumentsPicture,
  ReactPicture,
  SkylinePicture,
  WebhookPicture,
} from "./Illustrations";
import LightThreads from "./LightThreads";
import QuestionForm, {
  postQuestion,
  type QuestionFormHandle,
} from "./QuestionForm";

const suggestions = [
  { topic: "Code", question: "How do webhooks work?", Picture: WebhookPicture },
  { topic: "News", question: "What changed in React 19?", Picture: ReactPicture },
  {
    topic: "AI",
    question: "What are the main weaknesses of RAG?",
    Picture: DocumentsPicture,
  },
  {
    topic: "World",
    question: "What is the tallest building in Pakistan?",
    Picture: SkylinePicture,
  },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 5) return "Good night";
  if (hour < 12) return "Good morning";
  return hour < 18 ? "Good afternoon" : "Good evening";
}

export default function HomeSearch({
  freeQuestions,
}: {
  freeQuestions: { web: number; direct: number };
}) {
  const router = useRouter();
  const { isLoaded, isSignedIn, user } = useUser();
  const form = useRef<QuestionFormHandle>(null);

  const onAsk = async (question: string, webSearch: boolean) => {
    const { _id } = await postQuestion<{ _id: string }>(
      "/api/searchinput",
      question,
      webSearch
    );
    router.push("/search/" + _id);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-10 md:px-10 md:py-14">
      {/* Keeps its height while loading so the page doesn't jump. */}
      <p className="min-h-7 text-center text-base font-semibold text-accent-foreground md:text-lg">
        {isLoaded &&
          (isSignedIn
            ? `${greeting()}${user.firstName ? `, ${user.firstName}` : ""}`
            : "Free to try, no account needed")}
      </p>
      <h1 className="rise mt-3 max-w-3xl text-center text-[2.6rem] leading-[1.04] font-extrabold tracking-[-0.045em] text-balance md:text-[4.25rem]">
        Know where every answer{" "}
        <span className="bg-linear-to-r from-[#7c5cff] to-[#4aa8ff] bg-clip-text text-transparent">
          comes from
        </span>
      </h1>
      <div className="rise relative mt-9 w-full max-w-3xl [animation-delay:80ms] md:mt-11">
        <LightThreads />
        <QuestionForm
          placeholder="Ask anything"
          onAsk={onAsk}
          autoFocus
          large
          ref={form}
        />
      </div>
      <p className="mt-4 min-h-5 text-center text-sm text-muted-foreground">
        {isLoaded &&
          !isSignedIn &&
          `${freeQuestions.web} web searches and ${freeQuestions.direct} direct questions a day`}
      </p>
      <section aria-label="Good first questions" className="mt-9 w-full md:mt-12">
        <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {suggestions.map(({ topic, question, Picture }, index) => (
            <li
              key={question}
              className="rise flex"
              style={{ animationDelay: `${160 + index * 70}ms` }}
            >
              <button
                type="button"
                onClick={() => form.current?.ask(question)}
                className="group flex w-full flex-col rounded-3xl border bg-(--composer) p-2 text-left shadow-soft transition duration-300 hover:-translate-y-1.5 hover:border-primary hover:shadow-[0_28px_60px_-28px_var(--composer-glow)] motion-reduce:transform-none"
              >
                <span className="block aspect-[5/3] w-full overflow-hidden rounded-2xl">
                  <Picture />
                </span>
                <span className="flex w-full flex-1 flex-col gap-1 px-2.5 pt-3.5 pb-2.5">
                  <span className="flex items-center justify-between text-sm font-semibold text-accent-foreground">
                    {topic}
                    <ArrowUpRight
                      aria-hidden
                      className="size-4.5 opacity-50 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    />
                  </span>
                  <span className="text-[0.9375rem] leading-snug font-semibold text-pretty">
                    {question}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
