import { DAILY_LIMITS } from "@/lib/rateLimit";
import HomeSearch from "./_components/HomeSearch";
import { Waves } from "./_components/Illustrations";

export default function Home() {
  return (
    <main className="isolate flex-1 overflow-hidden">
      <Waves />
      <HomeSearch
        freeQuestions={{
          web: DAILY_LIMITS.web.guest,
          direct: DAILY_LIMITS.direct.guest,
        }}
      />
    </main>
  );
}
