const MAX_EXCERPT_LENGTH = 260;
/** Fragments with fewer words than this can't win by being short. */
const FULL_SENTENCE_WORDS = 9;
const WORD = /[\p{L}\p{N}]+/gu;

function wordsOf(text: string) {
  // Short words such as "the" and "of" match everything, but numbers matter.
  return new Set(
    (text.toLowerCase().match(WORD) ?? []).filter(
      (word) => word.length > 3 || /\d/.test(word)
    )
  );
}

/** Splits page text into sentences, without Markdown signs or search gaps. */
function sentencesOf(content: string) {
  return content
    // Wikipedia's reference numbers, then links, which keep only their text.
    .replace(/\[(?:\\?\[)[^\]]*\]\]?\(#[^)]*\)/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/<\/?(?:ul|ol|li|p|br|div|span)\b[^>]*>/gi, " ")
    .split(/\[\.\.\.\]|\n+|(?<=[.!?])\s+(?=\S)/)
    .map((part) => part.replace(/^[\s#>*|-]+|[\s*|]+$/g, "").replace(/\s+/g, " "))
    .filter((part) => part.length > 0);
}

/**
 * Finds the sentence of a source that best matches a claim. The text is always
 * copied from the source, never written by the model.
 */
export function findExcerpt(content: string, claim: string) {
  const claimWords = wordsOf(claim);
  let best = "";
  let bestScore = -1;
  let bestSize = 0;
  for (const sentence of sentencesOf(content)) {
    const words = wordsOf(sentence);
    if (words.size === 0) continue;
    let shared = 0;
    for (const word of words) {
      if (claimWords.has(word)) shared += /\d/.test(word) ? 2 : 1;
    }
    // Long sentences share words by chance, so they need more of them.
    const score = shared / Math.sqrt(Math.max(words.size, FULL_SENTENCE_WORDS));
    if (score > bestScore || (score === bestScore && words.size > bestSize)) {
      [best, bestScore, bestSize] = [sentence, score, words.size];
    }
  }
  if (best.length <= MAX_EXCERPT_LENGTH) return best;
  return `${best.slice(0, MAX_EXCERPT_LENGTH).replace(/\s+\S*$/, "")}…`;
}
