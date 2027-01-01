import { DAILY_LIMITS } from "@/lib/rateLimit";
import ChatInputBox from "./_components/ChatInputBox";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center">
      <ChatInputBox freeQuestions={DAILY_LIMITS.guest} />
    </main>
  );
}
