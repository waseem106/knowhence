"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readAnswerStream } from "@/lib/readAnswerStream";
import type { Source } from "@/model/SearchInput";
import AnswerMarkdown from "./AnswerMarkdown";
import SourceList from "./SourceList";

export interface TurnData {
  id: string;
  question: string;
  answer: string | null;
  sources: Source[];
}

const BUSY_RETRY_MS = 2000;
const CONNECTION_ERROR = "The connection was lost. Please try again.";

export default function TurnView({
  searchId,
  turn,
  onAnswered,
}: {
  searchId: string;
  turn: TurnData;
  onAnswered?: () => void;
}) {
  const router = useRouter();
  const [answer, setAnswer] = useState(turn.answer ?? "");
  const [sources, setSources] = useState(turn.sources);
  const [isDone, setIsDone] = useState(turn.answer !== null);
  const [error, setError] = useState("");
  const [canRetry, setCanRetry] = useState(true);

  const loadAnswer = useCallback(
    async (signal: AbortSignal) => {
      setError("");
      setAnswer("");
      try {
        const res = await fetch(`/api/searches/${searchId}/answer`, {
          method: "POST",
          signal,
        });
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          if (data.code === "answered") return router.refresh();
          if (data.code === "busy") {
            // Another tab, or this page before a reload, is writing it.
            await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_MS));
            if (!signal.aborted) await loadAnswer(signal);
            return;
          }
          setCanRetry(data.code !== "failed");
          setError(data.error ?? CONNECTION_ERROR);
          return;
        }

        for await (const event of readAnswerStream(res.body)) {
          if (signal.aborted) return;
          if (event.type === "sources") setSources(event.sources);
          if (event.type === "text") setAnswer((text) => text + event.text);
          if (event.type === "error") return setError(event.error);
          if (event.type === "done") {
            setIsDone(true);
            onAnswered?.();
            return;
          }
        }
        setError(CONNECTION_ERROR);
      } catch {
        if (!signal.aborted) setError(CONNECTION_ERROR);
      }
    },
    [searchId, router, onAnswered]
  );

  useEffect(() => {
    if (isDone) return;
    const controller = new AbortController();
    // Waiting a tick stops React's development double-run from asking twice.
    const timer = setTimeout(() => void loadAnswer(controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isDone, loadAnswer]);

  // The server sent a saved answer after a refresh.
  const savedAnswer = turn.answer;
  const shownAnswer = savedAnswer ?? answer;
  const shownSources = savedAnswer === null ? sources : turn.sources;
  const isWorking = savedAnswer === null && !isDone && !error;

  return (
    <article className="space-y-4">
      <h2 className="text-2xl font-semibold break-words">{turn.question}</h2>
      <SourceList sources={shownSources} />
      {isWorking && !shownAnswer && (
        <p role="status" className="animate-pulse text-gray-500">
          {shownSources.length > 0
            ? `Reading ${shownSources.length} sources…`
            : "Searching the web…"}
        </p>
      )}
      {shownAnswer && (
        <AnswerMarkdown answer={shownAnswer} sources={shownSources} />
      )}
      {error && savedAnswer === null && (
        <div role="alert" className="space-y-2 text-sm text-red-600">
          <p>{error}</p>
          {canRetry && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadAnswer(new AbortController().signal)}
            >
              Try again
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
