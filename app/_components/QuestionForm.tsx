"use client";
import { SignUpButton } from "@clerk/nextjs";
import { ArrowUp, Globe, LoaderCircle } from "lucide-react";
import { usePathname } from "next/navigation";
import {
  type FormEvent,
  type KeyboardEvent,
  type Ref,
  useImperativeHandle,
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
  /** Asks a question for the reader, with the web search switch as it is. */
  ask: (question: string) => void;
}

function WebSearchSwitch() {
  const isOn = useWebSearch();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label="Web search"
      title={
        isOn
          ? "On: answers show their sources"
          : "Off: the AI answers from what it knows"
      }
      onClick={() => saveWebSearch(!isOn)}
      className={cn(
        "flex h-11 shrink-0 items-center gap-2.5 rounded-full px-3.5 text-sm font-semibold transition-colors",
        isOn
          ? "bg-accent text-accent-foreground"
          : "text-muted-foreground hover:bg-accent/60"
      )}
    >
      <Globe aria-hidden className="size-4.5" />
      <span className="max-sm:sr-only">Web search</span>
      <span
        aria-hidden
        className={cn(
          "flex h-5 w-9 items-center rounded-full p-0.5 transition-colors",
          isOn ? "bg-primary" : "bg-muted-foreground/35"
        )}
      >
        <span
          className={cn(
            "size-4 rounded-full bg-white shadow-sm transition-transform",
            isOn && "translate-x-4"
          )}
        />
      </span>
    </button>
  );
}

export default function QuestionForm({
  placeholder,
  onAsk,
  autoFocus,
  large,
  isBusy,
  clearAfterSending,
  ref,
}: {
  placeholder: string;
  /** Sends the question with postQuestion, whose errors are shown here. */
  onAsk: (question: string, webSearch: boolean) => Promise<void>;
  autoFocus?: boolean;
  large?: boolean;
  /** The last question is still being answered. The next one can be typed. */
  isBusy?: boolean;
  clearAfterSending?: boolean;
  ref?: Ref<QuestionFormHandle>;
}) {
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<QuestionError | null>(null);
  const webSearch = useWebSearch();
  const path = usePathname();
  const isBlocked = isSubmitting || !!isBusy;

  const ask = async (text: string) => {
    if (!text.trim() || isBlocked) return;
    // Stays in the box, so nothing is lost if it can't be sent.
    setQuestion(text);
    setIsSubmitting(true);
    setError(null);
    try {
      await onAsk(text, webSearch);
      if (clearAfterSending) setQuestion("");
    } catch (error) {
      setError(
        error instanceof QuestionError ? error : new QuestionError(FALLBACK_ERROR)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useImperativeHandle(ref, () => ({
    ask: (text) => void ask(text),
  }));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void ask(question);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter also confirms a word in Japanese or Chinese keyboards.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    void ask(question);
  };

  return (
    <div className="w-full">
      <form
        onSubmit={onSubmit}
        className={cn(
          "composer",
          large
            ? "rounded-[1.75rem] p-3"
            : "flex items-end gap-1.5 rounded-[1.75rem] p-1.5 pl-3 md:gap-2"
        )}
      >
        <textarea
          rows={large ? 2 : 1}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label="Your question"
          maxLength={2000}
          autoFocus={autoFocus}
          className={cn(
            // Grows with the question, in browsers that can.
            "field-sizing-content max-h-52 w-full min-w-0 flex-1 resize-none font-medium outline-none placeholder:text-muted-foreground",
            large
              ? "min-h-20 px-3 pt-2.5 text-lg md:text-xl"
              : "min-h-11 px-2 py-2.5"
          )}
        />
        <div
          className={cn(
            "flex shrink-0 items-center gap-2",
            large && "mt-1 justify-between"
          )}
        >
          <WebSearchSwitch />
          <button
            type="submit"
            disabled={isBlocked || !question.trim()}
            aria-label="Ask"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_24px_-8px_var(--primary)] transition hover:scale-105 hover:bg-primary/90 disabled:scale-100 disabled:opacity-45 disabled:shadow-none motion-reduce:transform-none"
          >
            {isBlocked ? (
              <LoaderCircle
                aria-hidden
                className="size-5 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <ArrowUp aria-hidden className="size-5" />
            )}
          </button>
        </div>
      </form>
      {error && (
        <div
          role="alert"
          className="mx-auto mt-3 flex w-fit flex-wrap items-center justify-center gap-3 rounded-2xl bg-card px-4 py-2 text-center text-sm font-medium text-destructive shadow-soft"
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
