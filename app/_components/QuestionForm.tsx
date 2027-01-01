"use client";
import { ArrowRight } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";

const FALLBACK_ERROR = "Your question could not be sent. Please try again.";

export default function QuestionForm({
  placeholder,
  onAsk,
  autoFocus,
}: {
  placeholder: string;
  /** Sends the question. Throw an Error to show its message under the form. */
  onAsk: (question: string) => Promise<void>;
  autoFocus?: boolean;
}) {
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage("");
    try {
      await onAsk(question);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : FALLBACK_ERROR);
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
      {errorMessage && (
        <p role="alert" className="mt-2 text-center text-sm text-red-600">
          {errorMessage}
        </p>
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
  if (!res?.ok || !data) throw new Error(data?.error ?? FALLBACK_ERROR);
  return data as T;
}
