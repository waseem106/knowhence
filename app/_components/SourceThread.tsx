"use client";
import { type RefObject, useEffect, useState } from "react";
import type { Citation } from "./CitationContext";

/** How far below the citation the line runs, so it stays between text lines. */
const DROP = 4;
const MIN_GAP = 16;

/** The line from a citation, under its sentence, to what the source says. */
function createPath(container: HTMLElement, button: HTMLElement, panel: HTMLElement) {
  const block = button.closest(".answer");
  if (!block || panel.getClientRects().length === 0) return "";
  const origin = container.getBoundingClientRect();
  const from = button.getBoundingClientRect();
  const to = panel.getBoundingClientRect();
  const edge = block.getBoundingClientRect().right - origin.left;
  const x1 = from.left + from.width / 2 - origin.left;
  const y1 = from.bottom - origin.top;
  const x2 = to.left - origin.left;
  const y2 = to.top - origin.top + 30;
  if (x2 - edge < MIN_GAP) return "";
  const y = y1 + DROP;
  const bend = (x2 - edge) * 0.55;
  return `M${x1} ${y1}Q${x1} ${y} ${x1 + 8} ${y}H${edge}C${edge + bend} ${y} ${x2 - bend} ${y2} ${x2} ${y2}`;
}

export default function SourceThread({
  citation,
  containerRef,
  panelRef,
}: {
  citation: Citation;
  containerRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
}) {
  const [path, setPath] = useState("");

  useEffect(() => {
    const container = containerRef.current;
    const panel = panelRef.current;
    if (!container || !panel) return;
    const draw = () => setPath(createPath(container, citation.button, panel));
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(container);
    observer.observe(panel);
    // The panel stays in view while a long answer scrolls.
    window.addEventListener("scroll", draw, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", draw);
    };
  }, [citation, containerRef, panelRef]);

  return (
    <svg
      aria-hidden
      fill="none"
      className="pointer-events-none absolute inset-0 z-10 size-full max-lg:hidden"
    >
      <path
        key={citation.id}
        d={path}
        pathLength={1}
        stroke="var(--primary)"
        strokeWidth="2"
        className="source-thread"
      />
    </svg>
  );
}
