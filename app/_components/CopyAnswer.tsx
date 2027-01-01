"use client";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import type { Source } from "@/model/SearchInput";

/** Copies the answer as text, with its sources below it. */
export default function CopyAnswer({
  answer,
  sources,
}: {
  answer: string;
  sources: Source[];
}) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const copy = async () => {
    const list = sources.map(
      ({ title, url }, index) => `[${index + 1}] ${title}: ${url}`
    );
    const text = [answer, ...(list.length ? ["Sources", ...list] : [])];
    await navigator.clipboard.writeText(text.join("\n\n"));
    setIsCopied(true);
  };

  const Icon = isCopied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={() => void copy().catch(() => {})}
      className="-ml-3 flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-accent-foreground"
    >
      <Icon aria-hidden className="size-4.5" />
      <span aria-live="polite">{isCopied ? "Copied" : "Copy"}</span>
    </button>
  );
}
