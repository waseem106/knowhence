"use client";
import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight, Search } from "lucide-react";
import { usePathname } from "next/navigation";
import { type FormEvent, type RefObject, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FALLBACK_ERROR = "Your question could not be sent. Please try again.";

class QuestionError extends Error {
  constructor(
    message: string,
    readonly code?: string
  ) {
    super(message);
  }
}

export default function QuestionForm({
  placeholder,
  value: question,
  onChange,
  onAsk,
  autoFocus,
  large,
  formRef,
}: {
  placeholder: string;
  value: string;
  onChange: (question: string) => void;
  /** Sends the question with postQuestion, whose errors are shown here. */
  onAsk: (question: string) => Promise<void>;
  autoFocus?: boolean;
  large?: boolean;
  formRef?: RefObject<HTMLFormElement | null>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<QuestionError | null>(null);
  const path = usePathname();

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setError(null);
    try {
      await onAsk(question);
    } catch (error) {
      setError(
        error instanceof QuestionError ? error : new QuestionError(FALLBACK_ERROR)
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <form
        ref={formRef}
        onSubmit={onSubmit}
        className={cn(
          "flex w-full items-center gap-3 rounded-full border bg-card shadow-soft focus-within:border-primary",
          large ? "p-2 pl-5 md:p-2.5 md:pl-7" : "p-1.5 pl-5"
        )}
      >
        <Search aria-hidden className="size-5 shrink-0 text-accent-foreground" />
        <input
          type="text"
          value={question}
          onChange={(event) => onChange(event.target.value)}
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
          className="mt-2 flex flex-wrap items-center justify-center gap-3 text-sm font-medium text-destructive"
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
export async function postQuestion<T>(url: string, question: string) {
  const res = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ searchInput: question }),
    headers: { "Content-Type": "application/json" },
  }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok || !data) {
    throw new QuestionError(data?.error ?? FALLBACK_ERROR, data?.code);
  }
  return data as T;
}
