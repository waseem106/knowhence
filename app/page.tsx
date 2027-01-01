import { DAILY_LIMITS } from "@/lib/rateLimit";
import HomeSearch from "./_components/HomeSearch";
import { Waves } from "./_components/Illustrations";

export default function Home() {
  return (
    <main className="isolate flex-1 overflow-hidden">
      <Waves />
      <HomeSearch freeQuestions={DAILY_LIMITS.guest} />
    </main>
  );
}
