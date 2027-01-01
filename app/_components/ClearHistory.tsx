"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const buttonStyle =
  "min-h-11 rounded-xl border bg-card px-4 text-[0.9375rem] font-semibold";

/** Deletes every saved question, after asking once more. */
export default function ClearHistory({ label }: { label: string }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  const clear = () =>
    startTransition(async () => {
      const res = await fetch("/api/searches", { method: "DELETE" }).catch(
        () => null
      );
      setIsAsking(false);
      setMessage(
        res?.ok
          ? "Your history is deleted."
          : "Your history could not be deleted. Please try again."
      );
      if (res?.ok) router.refresh();
    });

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <p role="status" className="text-sm font-medium text-muted-foreground">
        {isAsking ? "Delete everything? This can't be undone." : message}
      </p>
      {isAsking ? (
        <>
          <button
            type="button"
            onClick={clear}
            disabled={isPending}
            className={`${buttonStyle} border-destructive text-destructive disabled:opacity-50`}
          >
            {isPending ? "Deleting…" : "Yes, delete"}
          </button>
          <button
            type="button"
            onClick={() => setIsAsking(false)}
            disabled={isPending}
            className={`${buttonStyle} hover:border-primary`}
          >
            Cancel
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => {
            setMessage("");
            setIsAsking(true);
          }}
          className={`${buttonStyle} hover:border-primary`}
        >
          {label}
        </button>
      )}
    </div>
  );
}
