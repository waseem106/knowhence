import { DAILY_LIMITS } from "@/lib/rateLimit";
import HomeSearch from "./_components/HomeSearch";

export default function Home() {
  return (
    <main className="isolate flex flex-1 flex-col overflow-hidden">
      <div aria-hidden className="ambient absolute inset-0 -z-10" />
      <HomeSearch
        freeQuestions={{
          web: DAILY_LIMITS.web.guest,
          direct: DAILY_LIMITS.direct.guest,
        }}
      />
    </main>
  );
}
