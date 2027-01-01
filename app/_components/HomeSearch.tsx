"use client";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  DocumentsPicture,
  ReactPicture,
  SkylinePicture,
  WebhookPicture,
} from "./Illustrations";
import Logo from "./Logo";
import QuestionForm, { postQuestion } from "./QuestionForm";

const suggestions = [
  { question: "How do webhooks work?", Picture: WebhookPicture },
  { question: "What changed in React 19?", Picture: ReactPicture },
  { question: "What are the main weaknesses of RAG?", Picture: DocumentsPicture },
  { question: "What is the tallest building in Pakistan?", Picture: SkylinePicture },
];

export default function HomeSearch({
  freeQuestions,
}: {
  freeQuestions: number;
}) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const [question, setQuestion] = useState("");
  const form = useRef<HTMLFormElement>(null);

  const onAsk = async (text: string) => {
    const { _id } = await postQuestion<{ _id: string }>(
      "/api/searchinput",
      text
    );
    router.push("/search/" + _id);
  };

  const askSuggestion = (text: string) => {
    // The form sends what is in the box, so that has to be updated first.
    flushSync(() => setQuestion(text));
    form.current?.requestSubmit();
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-7 px-5 py-14 md:px-10 md:py-28">
      <div className="space-y-3 text-center">
        <h1 className="text-[2.5rem] leading-none md:text-6xl">
          <Logo />
        </h1>
        <p className="text-lg font-medium text-muted-foreground md:text-xl">
          Know where every answer comes from.
        </p>
      </div>
      <div className="w-full max-w-3xl">
        <QuestionForm
          placeholder="Ask anything"
          value={question}
          onChange={setQuestion}
          onAsk={onAsk}
          autoFocus
          large
          formRef={form}
        />
      </div>
      {/* Keeps its height while loading so the page doesn't jump. */}
      <p className="-mt-2 min-h-5 text-sm text-muted-foreground">
        {isLoaded &&
          !isSignedIn &&
          `${freeQuestions} free questions a day, no account needed`}
      </p>
      <section className="w-full md:mt-6">
        <h2 className="mb-4 text-xl font-bold tracking-tight">
          Good first questions
        </h2>
        <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
          {suggestions.map(({ question: text, Picture }) => (
            <li key={text} className="flex">
              <button
                type="button"
                onClick={() => askSuggestion(text)}
                className="flex w-full flex-col overflow-hidden rounded-2xl border bg-card text-left shadow-soft transition-transform hover:-translate-y-1 motion-reduce:transition-none"
              >
                <Picture />
                <span className="p-4 text-[0.9375rem] leading-snug font-semibold">
                  {text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
