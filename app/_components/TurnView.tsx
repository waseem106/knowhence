"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readAnswerStream } from "@/lib/readAnswerStream";
import { cn } from "@/lib/utils";
import type { AnswerMode, Insights, Source } from "@/model/SearchInput";
import AnswerMarkdown from "./AnswerMarkdown";
import { type Citation, CitationContext, readClaim } from "./CitationContext";
import { Disagreement, NextQuestions, QuickFacts } from "./InsightViews";
import type { QuestionFormHandle } from "./QuestionForm";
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

const BUSY_RETRY_MS = 2000;
const CONNECTION_ERROR = "The connection was lost. Please try again.";

export default function TurnView({
  searchId,
  turn,
  onAnswered,
  onAskNext,
}: {
  searchId: string;
  turn: TurnData;
  onAnswered?: () => void;
  /** Only the newest answer suggests what to ask next. */
  onAskNext?: QuestionFormHandle["ask"];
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
      setError("");
      setAnswer("");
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
            onAnswered?.();
            return;
          }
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
          if (event.type === "model") setModel(event.name);
          if (event.type === "text") setAnswer((text) => text + event.text);
          if (event.type === "error") return setError(event.error);
          if (event.type === "insights") setInsights(event.insights);
          if (event.type === "done") {
            isComplete = true;
            setIsDone(true);
            onAnswered?.();
          }
        }
        if (!isComplete) setError(CONNECTION_ERROR);
      } catch {
        if (!signal.aborted && !isComplete) setError(CONNECTION_ERROR);
      }
    },
    [searchId, onAnswered],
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
          "relative grid items-start gap-6",
          !isDirect && "lg:grid-cols-[minmax(0,1fr)_18rem]",
        )}
      >
        <article className="space-y-6 rounded-3xl border bg-card p-5 shadow-soft md:p-8">
          <h2 className="text-2xl leading-tight font-extrabold tracking-tight text-balance break-words md:text-[2rem]">
            {turn.question}
          </h2>
          {isWorking && !answer && (
            <p
              role="status"
              className="animate-pulse text-muted-foreground motion-reduce:animate-none"
            >
              {isDirect
                ? "Thinking…"
                : sources.length > 0
                  ? `Reading ${sources.length} sources…`
                  : "Searching the web…"}
            </p>
          )}
          {answer && <AnswerMarkdown answer={answer} />}
          {insights?.disagreement && (
            <Disagreement
              disagreement={insights.disagreement}
              sources={sources}
            />
          )}
          <SourceList sources={sources} />
          {isDone && isDirect && (
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-2xl bg-accent px-5 py-4">
              <p className="text-[0.9375rem] font-medium">
                {`Written by ${model ?? "AI"} from what it has learned. It has no sources, so check anything important.`}
              </p>
              {onAskNext && (
                <button
                  type="button"
                  onClick={() => onAskNext(turn.question, true)}
                  className="flex min-h-11 items-center gap-2 rounded-xl border border-primary bg-card px-4 text-[0.9375rem] font-semibold text-accent-foreground hover:bg-primary hover:text-primary-foreground"
                >
                  <Globe aria-hidden className="size-4.5" />
                  Check with web search
                </button>
              )}
            </div>
          )}
          {isDone && !isDirect && model && (
            <p className="text-sm text-muted-foreground">
              Written by {model} from the sources above.
            </p>
          )}
          {error && (
            <div
              role="alert"
              className="space-y-2 text-sm font-medium text-destructive"
            >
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
