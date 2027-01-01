import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** The logo, drawn again and again while an answer is on its way. */
function DrawingLogo() {
  return (
    <svg aria-hidden viewBox="0 0 28 28" fill="none" className="size-9 shrink-0">
      <circle cx="5" cy="22.5" r="4" fill="var(--logo)" />
      <path
        d="M5 22.5C15 22.5 9 9 17 8"
        stroke="var(--logo)"
        strokeWidth="2.8"
        pathLength={1}
        strokeDasharray="1"
        className="logo-draw"
      />
      <circle cx="20.5" cy="7.5" r="5.2" stroke="currentColor" strokeWidth="3.2" />
    </svg>
  );
}

/** What is happening before the first words of an answer arrive. */
export default function AnswerProgress({
  isDirect,
  sourceCount,
}: {
  isDirect: boolean;
  sourceCount: number;
}) {
  const hasSources = sourceCount > 0;
  const title = isDirect
    ? "Thinking it through"
    : hasSources
      ? `Reading ${sourceCount} sources`
      : "Searching the web";
  const steps = isDirect
    ? []
    : [
        { label: "Search", isDone: hasSources, isNow: !hasSources },
        { label: "Read", isDone: false, isNow: hasSources },
        { label: "Answer", isDone: false, isNow: false },
      ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <p role="status" className="flex items-center gap-3.5 text-lg font-semibold">
          <DrawingLogo />
          {title}…
        </p>
        {steps.length > 0 && (
          <ol aria-hidden className="flex items-center gap-2 text-sm font-semibold">
            {steps.map(({ label, isDone, isNow }, index) => (
              <li key={label} className="flex items-center gap-2">
                {index > 0 && <span className="h-px w-5 bg-border md:w-8" />}
                <span
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1 text-muted-foreground",
                    isNow && "border-primary bg-accent text-accent-foreground",
                    isDone && "text-accent-foreground"
                  )}
                >
                  {isDone && <Check className="size-3.5" />}
                  {label}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div aria-hidden className="max-w-2xl space-y-4">
        {["w-full", "w-11/12", "w-4/5", "w-3/5"].map((width, index) => (
          <div
            key={width}
            className={cn("skeleton", width)}
            style={{ animationDelay: `${index * 120}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
