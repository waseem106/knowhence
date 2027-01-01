"use client";
import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight, Globe } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  type FormEvent,
  type Ref,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { saveWebSearch, useWebSearch } from "@/lib/webSearchPreference";

const FALLBACK_ERROR = "Your question could not be sent. Please try again.";

class QuestionError extends Error {
  constructor(
    message: string,
    readonly code?: string
  ) {
    super(message);
  }
}

export interface QuestionFormHandle {
  /** Asks a question for the reader. Uses the web search switch by default. */
  ask: (question: string, webSearch?: boolean) => void;
}

export default function QuestionForm({
  placeholder,
  onAsk,
  autoFocus,
  large,
  ref,
}: {
  placeholder: string;
  /** Sends the question with postQuestion, whose errors are shown here. */
  onAsk: (question: string, webSearch: boolean) => Promise<void>;
  autoFocus?: boolean;
  large?: boolean;
  ref?: Ref<QuestionFormHandle>;
}) {
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<QuestionError | null>(null);
  const webSearch = useWebSearch();
  const input = useRef<HTMLInputElement>(null);
  const path = usePathname();

  const ask = async (text: string, useWeb = webSearch) => {
    if (!text.trim() || isSubmitting) return;
    // Stays in the box, so nothing is lost if it can't be sent.
    setQuestion(text);
    setIsSubmitting(true);
    setError(null);
    try {
      await onAsk(text, useWeb);
    } catch (error) {
      setError(
        error instanceof QuestionError ? error : new QuestionError(FALLBACK_ERROR)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useImperativeHandle(ref, () => ({
    ask: (text, useWeb) => void ask(text, useWeb),
  }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(question);
  };

  return (
    <div className="w-full">
      <form
        onSubmit={onSubmit}
        className={cn(
          "flex w-full items-center gap-2 rounded-full border bg-card shadow-soft focus-within:border-primary md:gap-3",
          large ? "p-2 pl-5 md:p-2.5 md:pl-7" : "p-1.5 pl-5"
        )}
      >
        <input
          ref={input}
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={placeholder}
          aria-label="Your question"
          maxLength={2000}
          autoFocus={autoFocus}
          className={cn(
            "h-11 min-w-0 flex-1 font-medium outline-none placeholder:text-muted-foreground",
            large && "md:h-13 md:text-lg"
          )}
        />
        <button
          type="button"
          aria-pressed={webSearch}
          aria-label="Web search"
          title={
            webSearch
              ? "Web search is on: answers show their sources"
              : "Web search is off: the AI answers from what it knows"
          }
          onClick={() => {
            saveWebSearch(!webSearch);
            input.current?.focus();
          }}
          className={cn(
            "flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border px-3 text-sm font-semibold max-sm:w-11 max-sm:px-0",
            webSearch
              ? "border-primary bg-accent text-accent-foreground"
              : "text-muted-foreground hover:border-primary"
          )}
        >
          <span className="relative">
            <Globe aria-hidden className="size-4.5" />
            {!webSearch && (
              // A line through the globe, so "off" doesn't rely on colour.
              <span className="absolute top-1/2 -left-0.5 h-0.5 w-5.5 -rotate-45 rounded-full bg-current ring-2 ring-card" />
            )}
          </span>
          <span className="max-sm:hidden">Web search</span>
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !question.trim()}
          aria-label="Ask"
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50",
            large && "md:size-13"
          )}
        >
          <ArrowRight aria-hidden className="size-5" />
        </button>
      </form>
      {error && (
        <div
          role="alert"
          className="mx-auto mt-2 flex w-fit flex-wrap items-center justify-center gap-3 rounded-2xl bg-background px-3 py-1 text-center text-sm font-medium text-destructive"
        >
          <p>{error.message}</p>
          {error.code === "guest_limit" && (
            <SignUpButton mode="modal" forceRedirectUrl={path}>
              <Button size="sm">Sign up free</Button>
            </SignUpButton>
          )}
        </div>
      )}
    </div>
  );
}

/** Posts a question and returns the reply, or throws a message to show. */
export async function postQuestion<T>(
  url: string,
  question: string,
  webSearch: boolean
) {
  const res = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ searchInput: question, webSearch }),
    headers: { "Content-Type": "application/json" },
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) {
    throw new QuestionError(data?.error ?? FALLBACK_ERROR, data?.code);
  }
  return data as T;
}
