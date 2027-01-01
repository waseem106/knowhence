import { findAndReplace } from "mdast-util-find-and-replace";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CITATION } from "@/lib/citations";
import type { Source } from "@/model/SearchInput";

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

export default function AnswerMarkdown({
  answer,
  sources,
}: {
  answer: string;
  sources: Source[];
}) {
  const components: Components = {
    a({ href, children }) {
      const number = Number(href?.match(CITATION_LINK)?.[1]);
      const source = sources[number - 1];
      // Only real sources become links, so a web page can't slip its own in.
      if (!source) return <>{children}</>;
      return (
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          title={source.title}
          aria-label={`Source ${number}: ${source.title}`}
          className="citation"
        >
          {number}
        </a>
      );
    },
  };

  return (
    <div className="answer">
      <Markdown
        remarkPlugins={[remarkGfm, remarkCitations]}
        disallowedElements={["img"]}
        components={components}
      >
        {answer}
      </Markdown>
    </div>
  );
}
