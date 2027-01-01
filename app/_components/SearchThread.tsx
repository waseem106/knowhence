"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import QuestionForm, { postQuestion } from "./QuestionForm";
import TurnView, { type TurnData } from "./TurnView";

/** A search with its follow-up questions. */
export default function SearchThread({
  searchId,
  initialTurns,
}: {
  searchId: string;
  initialTurns: TurnData[];
}) {
  const [turns, setTurns] = useState(initialTurns);
  const [isAnswered, setIsAnswered] = useState(
    initialTurns.at(-1)?.answer !== null
  );
  const onAnswered = useCallback(() => setIsAnswered(true), []);
  const newestTurn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length > initialTurns.length) {
      newestTurn.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns.length, initialTurns.length]);

  const onAsk = async (question: string) => {
    const turn = await postQuestion<TurnData>(
      `/api/searches/${searchId}/turns`,
      question
    );
    setIsAnswered(false);
    setTurns((current) => [...current, turn]);
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5">
      <div className="flex-1 space-y-10 pb-10">
        {turns.map((turn, index) => (
          <div
            key={turn.id}
            ref={index === turns.length - 1 ? newestTurn : undefined}
            // Leaves room to scroll a new follow-up to the top of the screen.
            className={
              index > 0 && index >= initialTurns.length
                ? "scroll-mt-4 last:min-h-[70svh]"
                : "scroll-mt-4"
            }
          >
            <TurnView searchId={searchId} turn={turn} onAnswered={onAnswered} />
          </div>
        ))}
      </div>
      {isAnswered && (
        <div className="sticky bottom-0 bg-background pb-5">
          <QuestionForm placeholder="Ask a follow-up" onAsk={onAsk} />
        </div>
      )}
    </main>
  );
}
