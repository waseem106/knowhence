"use client";
import { findAndReplace } from "mdast-util-find-and-replace";
import { memo, type ReactNode, useId } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CITATION } from "@/lib/citations";
import { cn } from "@/lib/utils";
import { readClaim, useCitations } from "./CitationContext";

const CITATION_LINK = /^#source-(\d+)$/;

/** Turns [1] in the text into a link to source 1, and [1, 2] into two links. Code blocks are left alone. */
function remarkCitations() {
  return (tree: Parameters<typeof findAndReplace>[0]) =>
    findAndReplace(
      tree,
      [
        CITATION,
        (_match: string, numbers: string) =>
          numbers.split(",").map((number) => ({
            type: "link" as const,
            url: `#source-${number.trim()}`,
            children: [{ type: "text" as const, value: number.trim() }],
          })),
      ],
      { ignore: ["link", "linkReference"] }
    );
}

function CitationButton({
  href,
  children,
}: {
  href?: string;
  children?: ReactNode;
}) {
  const id = useId();
  const { sources, selectedId, select } = useCitations();
  const citation = href?.match(CITATION_LINK);
  const number = Number(citation?.[1]);
  const source = sources[number - 1];
  // Only real sources can be opened, so a web page can't slip its own link in.
  // A number without a source, such as "step [1]", stays plain text.
  if (!source) return citation ? <>[{children}]</> : <>{children}</>;

  const isSelected = selectedId === id;
  return (
    <button
      type="button"
      data-citation={id}
      data-number={number}
      aria-pressed={isSelected}
      aria-label={`Source ${number}: ${source.title}`}
      title={source.title}
      onClick={({ currentTarget: button }) =>
        select({ id, number, claim: readClaim(button), button })
      }
      className={cn(
        "citation hover:bg-primary hover:text-primary-foreground",
        isSelected && "bg-primary text-primary-foreground"
      )}
    >
      {number}
    </button>
  );
}

// Defined once, so streaming more text never replaces the buttons.
const components: Components = {
  a: ({ href, children }) => (
    <CitationButton href={href}>{children}</CitationButton>
  ),
};
const remarkPlugins = [remarkGfm, remarkCitations];
const disallowedElements = ["img"];

export default memo(function AnswerMarkdown({ answer }: { answer: string }) {
  return (
    <div className="answer">
      <Markdown
        remarkPlugins={remarkPlugins}
        disallowedElements={disallowedElements}
        components={components}
      >
        {answer}
      </Markdown>
    </div>
  );
});
