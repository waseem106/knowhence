"use client";
import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";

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
  onAsk,
  autoFocus,
}: {
  placeholder: string;
  /** Sends the question with postQuestion, whose errors are shown here. */
  onAsk: (question: string) => Promise<void>;
  autoFocus?: boolean;
}) {
  const [question, setQuestion] = useState("");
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
        onSubmit={onSubmit}
        className="flex w-full items-center gap-3 rounded-3xl border-3 bg-background p-3 md:px-5"
      >
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={placeholder}
          aria-label="Your question"
          maxLength={2000}
          autoFocus={autoFocus}
          className="min-w-0 flex-1 focus:outline-none"
        />
        <Button
          type="submit"
          disabled={isSubmitting || !question.trim()}
          aria-label="Search"
        >
          <ArrowRight />
        </Button>
      </form>
      {error && (
        <div
          role="alert"
          className="mt-2 flex flex-wrap items-center justify-center gap-3 text-sm text-red-600"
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
