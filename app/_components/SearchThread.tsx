"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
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
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState(initialTurns);
  const [isAnswered, setIsAnswered] = useState(
    initialTurns.at(-1)?.answer !== null,
  );
  const onAnswered = useCallback(() => setIsAnswered(true), []);
  const newestTurn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length > initialTurns.length) {
      newestTurn.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns.length, initialTurns.length]);

  const onAsk = async (text: string) => {
    const turn = await postQuestion<TurnData>(
      `/api/searches/${searchId}/turns`,
      text,
    );
    setQuestion("");
    setIsAnswered(false);
    setTurns((current) => [...current, turn]);
  };

  const form = useRef<HTMLFormElement>(null);
  const onAskNext = (text: string) => {
    // The form sends what is in the box, so that has to be updated first.
    flushSync(() => setQuestion(text));
    form.current?.requestSubmit();
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-6 md:px-9">
      <div className="flex-1 space-y-8 pb-8">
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
            <TurnView
              searchId={searchId}
              turn={turn}
              onAnswered={onAnswered}
              onAskNext={
                isAnswered && index === turns.length - 1 ? onAskNext : undefined
              }
            />
          </div>
        ))}
      </div>
      {isAnswered && (
        <div className="sticky bottom-20 z-10 pb-4 md:bottom-0 md:pb-6">
          <QuestionForm
            placeholder="Ask a follow-up"
            formRef={form}
            value={question}
            onChange={setQuestion}
            onAsk={onAsk}
          />
        </div>
      )}
    </main>
  );
}
