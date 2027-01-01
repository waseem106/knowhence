import type { TurnData } from "@/app/_components/TurnView";
import type { Turn } from "@/model/SearchInput";

/** Plain values only, because React can't send database objects to the browser. */
export function toTurnData(turn: Turn): TurnData {
  return {
    id: turn._id.toString(),
    question: turn.question,
    answer: turn.answer ?? null,
    sources: turn.sources.map(({ title, url, content }) => ({
      title,
      url,
      content,
    })),
    insights: turn.insights ?? null,
  };
}
