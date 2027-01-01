"use client";
import { useClerk, useUser } from "@clerk/nextjs";
import Image from "next/image";
import { useRouter } from "next/navigation";
import logo from "@/public/logo.png";
import QuestionForm, { postQuestion } from "./QuestionForm";

function ChatInputBox() {
  const router = useRouter();
  const { isSignedIn } = useUser();
  const { openSignIn } = useClerk();

  const onAsk = async (question: string) => {
    if (!isSignedIn) {
      // A modal keeps the typed question on the page behind it.
      openSignIn();
      return;
    }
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
    </div>
  );
}

export default ChatInputBox;
