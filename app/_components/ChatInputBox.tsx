"use client";
import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import { useRouter } from "next/navigation";
import logo from "@/public/logo.png";
import QuestionForm, { postQuestion } from "./QuestionForm";

function ChatInputBox({ freeQuestions }: { freeQuestions: number }) {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();

  const onAsk = async (question: string) => {
    const { _id } = await postQuestion<{ _id: string }>(
      "/api/searchinput",
      question
    );
    router.push("/search/" + _id);
  };

  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-3 px-3">
      <header className="relative h-[62px] w-[180px] md:w-[260px]">
        <Image src={logo} alt="Perplexity" fill priority />
      </header>
      <QuestionForm placeholder="Ask anything" onAsk={onAsk} autoFocus />
      {/* Keeps its height while loading so the page doesn't jump. */}
      <p className="min-h-5 text-sm text-gray-500">
        {isLoaded &&
          !isSignedIn &&
          `Try ${freeQuestions} questions a day for free, no account needed.`}
      </p>
    </div>
  );
}

export default ChatInputBox;
