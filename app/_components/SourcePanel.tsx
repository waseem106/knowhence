"use client";
import { X } from "lucide-react";
import type { RefObject } from "react";
import { findExcerpt } from "@/lib/excerpt";
import { cn } from "@/lib/utils";
import type { Source } from "@/model/SearchInput";
import type { Citation } from "./CitationContext";

/**
 * Shows what a cited source says. It stands beside the answer on large
 * screens and slides up from the bottom on small ones.
 */
export default function SourcePanel({
  citation,
  source,
  isSheetOpen,
  onClose,
  panelRef,
}: {
  citation: Citation;
  source: Source;
  isSheetOpen: boolean;
  onClose: () => void;
  panelRef: RefObject<HTMLElement | null>;
}) {
  const excerpt = findExcerpt(source.content, citation.claim);
  return (
    <section
      ref={panelRef}
      aria-live="polite"
      aria-label={`Source ${citation.number}`}
      className={cn(
        "border-primary bg-card shadow-soft lg:block lg:rounded-2xl lg:border-2 lg:p-5",
        "max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:rounded-t-3xl max-lg:border-t-2 max-lg:p-5 max-lg:pb-8 md:max-lg:left-64",
        !isSheetOpen && "max-lg:hidden"
      )}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-accent-foreground">
          Source {citation.number} says
        </h3>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="-my-2 -mr-2 flex size-11 items-center justify-center lg:hidden"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      {excerpt && (
        <blockquote className="mt-2 leading-relaxed font-medium break-words">
          “{excerpt}”
        </blockquote>
      )}
      <a
        href={source.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-block max-w-full truncate text-sm font-semibold text-accent-foreground underline underline-offset-4"
      >
        {new URL(source.url).hostname.replace(/^www\./, "")}
      </a>
    </section>
  );
}
