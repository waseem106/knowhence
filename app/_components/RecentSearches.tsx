"use client";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface RecentSearch {
  id: string;
  title: string;
}

/** The latest questions of a signed-in user, for the sidebar. */
export default function RecentSearches() {
  const { isSignedIn } = useUser();
  const path = usePathname();
  const [searches, setSearches] = useState<RecentSearch[]>([]);

  useEffect(() => {
    if (!isSignedIn) return setSearches([]);
    const controller = new AbortController();
    // Runs on every page change, so a new question shows up at once.
    fetch("/api/searches", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: { searches: RecentSearch[] }) => setSearches(data.searches))
      // The list is an extra, and History still works without it.
      .catch(() => {});
    return () => controller.abort();
  }, [isSignedIn, path]);

  if (searches.length === 0) return null;
  return (
    <section className="flex min-h-0 flex-col">
      <h2 className="px-4 pb-2 text-sm font-semibold text-shell-muted">
        Recent questions
      </h2>
      <ul className="min-h-0 space-y-0.5 overflow-hidden">
        {searches.map(({ id, title }) => {
          const href = `/search/${id}`;
          return (
            <li key={id}>
              <Link
                href={href}
                aria-current={path === href ? "page" : undefined}
                className={cn(
                  "block truncate rounded-xl px-4 py-2.5 text-[0.9375rem] text-shell-muted hover:bg-white/6 hover:text-white",
                  path === href && "bg-white/10 font-medium text-white"
                )}
              >
                {title}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
