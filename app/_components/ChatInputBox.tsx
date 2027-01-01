"use client";
import { useClerk, useUser } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import logo from "@/public/logo.png";

function ChatInputBox() {
  const router = useRouter();
  const { isSignedIn } = useUser();
  const { openSignIn } = useClerk();
  const [question, setQuestion] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim() || isSubmitting) return;
    if (!isSignedIn) {
      // A modal keeps the typed question on the page behind it.
      openSignIn();
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/searchinput", {
        method: "POST",
        body: JSON.stringify({ searchInput: question }),
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.push("/search/" + data._id);
    } catch (error) {
      console.error("Failed to submit search", error);
      setErrorMessage("Your question could not be sent. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex w-full flex-col items-center justify-center px-3">
      <header className="relative h-[62px] w-[180px] md:w-[260px]">
        <Image src={logo} alt="Perplexity" fill priority />
      </header>
      <form
        onSubmit={onSubmit}
        className="my-3 flex w-full max-w-2xl items-center gap-3 rounded-3xl border-3 p-3 md:p-5"
      >
        <input
          type="text"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask anything"
          aria-label="Your question"
          maxLength={2000}
          autoFocus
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
        <p role="alert" className="text-sm text-red-600">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export default ChatInputBox;
