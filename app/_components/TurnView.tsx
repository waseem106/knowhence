"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Globe, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readAnswerStream } from "@/lib/readAnswerStream";
import { cn } from "@/lib/utils";
import type { AnswerMode, Insights, Source } from "@/model/SearchInput";
import AnswerMarkdown from "./AnswerMarkdown";
import AnswerProgress from "./AnswerProgress";
import { type Citation, CitationContext, readClaim } from "./CitationContext";
import CopyAnswer from "./CopyAnswer";
import { Disagreement, NextQuestions, QuickFacts } from "./InsightViews";
import SourceList from "./SourceList";
import SourcePanel from "./SourcePanel";
import SourceThread from "./SourceThread";

export interface TurnData {
  id: string;
  question: string;
  mode: AnswerMode;
  answer: string | null;
  /** The name of the AI model. Answers from before it was saved have none. */
  model: string | null;
  sources: Source[];
  insights: Insights | null;
}

export type TurnStatus = "working" | "answered" | "failed";

const BUSY_RETRY_MS = 2000;
const CONNECTION_ERROR = "The connection was lost. Please try again.";

export default function TurnView({
  searchId,
  turn,
  onStatus,
  isCentered,
  onAskNext,
}: {
  searchId: string;
  turn: TurnData;
  /** Hears whether this answer is being written. Must stay the same. */
  onStatus: (status: TurnStatus) => void;
  /** Centres a direct answer, when no answer with sources is beside it. */
  isCentered: boolean;
  /** Only the newest answer suggests what to ask next. */
  onAskNext?: (question: string) => void;
}) {
  const [answer, setAnswer] = useState(turn.answer ?? "");
  const [model, setModel] = useState(turn.model);
  const [sources, setSources] = useState(turn.sources);
  const [insights, setInsights] = useState(turn.insights);
  const [isDone, setIsDone] = useState(turn.answer !== null);
  const [error, setError] = useState("");
  const [canRetry, setCanRetry] = useState(true);

  const loadAnswer = useCallback(
    async (signal: AbortSignal) => {
      const fail = (message: string) => {
        setError(message);
        onStatus("failed");
      };
      setError("");
      setAnswer("");
      onStatus("working");
      let isComplete = false;
      try {
        const res = await fetch(`/api/searches/${searchId}/answer`, {
          method: "POST",
          signal,
        });
        if (!res.ok || !res.body) {
          const data = await res.json().catch(() => ({}));
          if (data.code === "answered") {
            setAnswer(data.turn.answer);
            setModel(data.turn.model);
            setSources(data.turn.sources);
            setInsights(data.turn.insights);
            setIsDone(true);
            onStatus("answered");
            return;
          }
          if (data.code === "busy") {
            // Another tab, or this page before a reload, is writing it.
            await new Promise((resolve) => setTimeout(resolve, BUSY_RETRY_MS));
            if (!signal.aborted) await loadAnswer(signal);
            return;
          }
          setCanRetry(data.code !== "failed");
          fail(data.error ?? CONNECTION_ERROR);
          return;
        }

        for await (const event of readAnswerStream(res.body)) {
          if (signal.aborted) return;
          if (event.type === "sources") setSources(event.sources);
          if (event.type === "model") setModel(event.name);
          if (event.type === "text") setAnswer((text) => text + event.text);
          if (event.type === "error") return fail(event.error);
          if (event.type === "insights") setInsights(event.insights);
          if (event.type === "done") {
            isComplete = true;
            setIsDone(true);
            onStatus("answered");
          }
        }
        if (!isComplete) fail(CONNECTION_ERROR);
      } catch {
        if (!signal.aborted && !isComplete) fail(CONNECTION_ERROR);
      }
    },
    [searchId, onStatus],
  );

  const needsAnswer = turn.answer === null;
  useEffect(() => {
    if (!needsAnswer) return;
    const controller = new AbortController();
    // Waiting a tick stops React's development double-run from asking twice.
    const timer = setTimeout(() => void loadAnswer(controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [needsAnswer, loadAnswer]);

  const isWorking = !isDone && !error;
  const isDirect = turn.mode === "direct";

  const container = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [citation, setCitation] = useState<Citation | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const selectedId = citation?.id ?? null;
  const citations = useMemo(
    () => ({
      sources,
      selectedId,
      select: (selected: Citation) => {
        setCitation(selected);
        setIsSheetOpen(true);
      },
    }),
    [sources, selectedId],
  );

  useEffect(() => {
    if (!isDone) return;
    // Starts with the first citation, to show that the numbers can be opened.
    const button =
      container.current?.querySelector<HTMLButtonElement>("[data-citation]");
    if (!button) return;
    setCitation({
      id: button.dataset.citation!,
      number: Number(button.dataset.number),
      claim: readClaim(button),
      button,
    });
  }, [isDone]);

  const citedSource = citation && sources[citation.number - 1];

  return (
    <CitationContext value={citations}>
      <div
        ref={container}
        className={cn(
          "relative grid items-start gap-x-14 gap-y-8",
          isDirect
            ? cn("max-w-3xl", isCentered && "mx-auto")
            : "lg:grid-cols-[minmax(0,1fr)_19rem]",
        )}
      >
        <article className="rise min-w-0 space-y-7">
          <header className="space-y-4">
            <p className="flex w-fit items-center gap-2 rounded-full bg-accent px-3.5 py-1.5 text-sm font-semibold text-accent-foreground">
              {isDirect ? (
                <Sparkles aria-hidden className="size-4" />
              ) : (
                <Globe aria-hidden className="size-4" />
              )}
              {isDirect
                ? "Direct answer"
                : sources.length > 0
                  ? `Web search, ${sources.length} sources`
                  : "Web search"}
            </p>
            <h2
              className={cn(
                "leading-[1.12] font-extrabold tracking-[-0.035em] text-balance break-words",
                // A long question is easier to read a little smaller.
                turn.question.length > 120
                  ? "text-2xl md:text-3xl"
                  : "text-3xl md:text-[2.75rem]",
              )}
            >
              {turn.question}
            </h2>
          </header>
          {isWorking && !answer && (
            <AnswerProgress isDirect={isDirect} sourceCount={sources.length} />
          )}
          {answer && <AnswerMarkdown answer={answer} />}
          {insights?.disagreement && (
            <Disagreement
              disagreement={insights.disagreement}
              sources={sources}
            />
          )}
          <SourceList sources={sources} />
          {isDone && (
            <div className="flex flex-wrap items-center justify-between gap-x-6 border-t pt-3">
              <CopyAnswer answer={answer} sources={sources} />
              {model && (
                <p className="text-sm text-muted-foreground">
                  Written by {model}
                </p>
              )}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="space-y-3 rounded-2xl border border-destructive/40 bg-card p-5 font-medium"
            >
              <p>{error}</p>
              {canRetry && (
                <Button
                  variant="outline"
                  onClick={() => void loadAnswer(new AbortController().signal)}
                >
                  Try again
                </Button>
              )}
            </div>
          )}
        </article>
        {!isDirect && (
          <aside className="grid gap-5 lg:sticky lg:top-6">
            {citation && citedSource && (
              <SourcePanel
                citation={citation}
                source={citedSource}
                isSheetOpen={isSheetOpen}
                onClose={() => setIsSheetOpen(false)}
                panelRef={panel}
              />
            )}
            {insights && <QuickFacts facts={insights.facts} />}
          </aside>
        )}
        {insights && onAskNext && (
          <NextQuestions questions={insights.nextQuestions} onAsk={onAskNext} />
        )}
        {citation && citedSource && (
          <SourceThread
            citation={citation}
            containerRef={container}
            panelRef={panel}
          />
        )}
      </div>
    </CitationContext>
  );
}
