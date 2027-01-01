"use client";
import { useEffect, useRef, useState } from "react";
import QuestionForm, {
  postQuestion,
  type QuestionFormHandle,
} from "./QuestionForm";
import TurnView, { type TurnData, type TurnStatus } from "./TurnView";

/** A search with its follow-up questions. */
export default function SearchThread({
  searchId,
  initialTurns,
}: {
  searchId: string;
  initialTurns: TurnData[];
}) {
  const [turns, setTurns] = useState(initialTurns);
  const [status, setStatus] = useState<TurnStatus>(
    initialTurns.at(-1)?.answer === null ? "working" : "answered",
  );
  const newestTurn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length > initialTurns.length) {
      newestTurn.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns.length, initialTurns.length]);

  const onAsk = async (question: string, webSearch: boolean) => {
    const turn = await postQuestion<TurnData>(
      `/api/searches/${searchId}/turns`,
      question,
      webSearch,
    );
    setStatus("working");
    setTurns((current) => [...current, turn]);
  };

  const form = useRef<QuestionFormHandle>(null);
  const onAskNext = (question: string) => form.current?.ask(question);

  return (
    <main className="isolate flex w-full flex-1 flex-col px-5 md:px-10">
      <div
        aria-hidden
        className="ambient absolute inset-x-0 top-0 -z-10 h-[44rem] opacity-60"
      />
      <div className="mx-auto w-full max-w-6xl flex-1 space-y-16 pt-8 pb-14 md:pt-14">
        {turns.map((turn, index) => (
          <div
            key={turn.id}
            ref={index === turns.length - 1 ? newestTurn : undefined}
            // Leaves room to scroll a new follow-up to the top of the screen.
            className={
              index > 0 && index >= initialTurns.length
                ? "scroll-mt-8 last:min-h-[70svh]"
                : "scroll-mt-8"
            }
          >
            <TurnView
              searchId={searchId}
              turn={turn}
              onStatus={setStatus}
              isCentered={turns.every(({ mode }) => mode === "direct")}
              onAskNext={
                status === "answered" && index === turns.length - 1
                  ? onAskNext
                  : undefined
              }
            />
          </div>
        ))}
      </div>
      <div className="sticky bottom-20 z-10 pb-3 md:bottom-0 md:pb-6">
        {/* Lets the text fade out before it reaches the question box. */}
        <div
          aria-hidden
          className="absolute -inset-x-5 -top-14 bottom-0 -z-10 bg-linear-to-t from-background via-background/90 to-transparent md:-inset-x-10"
        />
        <div className="mx-auto max-w-3xl">
          <QuestionForm
            placeholder="Ask a follow-up"
            ref={form}
            onAsk={onAsk}
            isBusy={status === "working"}
            clearAfterSending
          />
        </div>
      </div>
    </main>
  );
}
