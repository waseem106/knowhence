import { cn } from "@/lib/utils";

/** A dot linked to a ring: where an answer comes from, and the answer. */
export default function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[0.35em] font-extrabold tracking-[-0.04em]",
        className
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 28 28"
        fill="none"
        className="size-[1.1em] shrink-0"
      >
        <circle cx="5" cy="22.5" r="4" fill="var(--logo)" />
        <path
          d="M5 22.5C15 22.5 9 9 17 8"
          stroke="var(--logo)"
          strokeWidth="2.8"
        />
        <circle
          cx="20.5"
          cy="7.5"
          r="5.2"
          stroke="currentColor"
          strokeWidth="3.2"
        />
      </svg>
      Knowhence
    </span>
  );
}
