import type { Source } from "@/model/SearchInput";

const MAX_RESULTS = 6;
const MAX_CONTENT_LENGTH = 2000;

interface TavilyResult {
  title?: string;
  url?: string;
  content?: string;
}

function isWebUrl(url: string | undefined): url is string {
  return !!url && URL.canParse(url) && /^https?:$/.test(new URL(url).protocol);
}

/** Searches the web with Tavily and returns the pages an answer can cite. */
export async function searchWeb(
  query: string,
  signal: AbortSignal
): Promise<Source[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.TAVILY_API_KEY}`,
      "Content-Type": "application/json",
    },
    // "basic" costs one credit per search.
    body: JSON.stringify({
      query,
      search_depth: "basic",
      max_results: MAX_RESULTS,
    }),
    cache: "no-store",
    signal,
  });
  if (!res.ok) throw new Error(`Web search failed with status ${res.status}`);

  const data: { results?: TavilyResult[] } = await res.json();
  const sources = new Map<string, Source>();
  for (const { title, url, content } of data.results ?? []) {
    if (!isWebUrl(url) || sources.has(url)) continue;
    sources.set(url, {
      url,
      title: title?.trim() || new URL(url).hostname,
      content: (content ?? "").slice(0, MAX_CONTENT_LENGTH),
    });
  }
  return [...sources.values()];
}
