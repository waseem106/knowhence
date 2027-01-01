"use client";
import { createContext, useContext } from "react";
import type { Source } from "@/model/SearchInput";

export interface Citation {
  /** Identifies the button, because a source can be cited more than once. */
  id: string;
  number: number;
  /** The sentence in front of the number. */
  claim: string;
  button: HTMLButtonElement;
}

interface CitationContextValue {
  sources: Source[];
  selectedId: string | null;
  select: (citation: Citation) => void;
}

export const CitationContext = createContext<CitationContextValue>({
  sources: [],
  selectedId: null,
  select: () => {},
});

export const useCitations = () => useContext(CitationContext);

/** Reads the sentence that ends where the citation stands. */
export function readClaim(button: HTMLButtonElement) {
  const block = button.closest("p, li, td, th, h1, h2, h3, h4") ?? button;
  const range = document.createRange();
  range.setStart(block, 0);
  range.setEndBefore(button);
  const content = range.cloneContents();
  content.querySelectorAll("button").forEach((other) => other.remove());
  const text = (content.textContent ?? "").trim();
  return text.split(/(?<=[.!?])\s+(?=\p{Lu})/u).at(-1) ?? text;
}
