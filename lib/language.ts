/** Messages with fewer words than this, like "hi", don't show a language. */
const MIN_WORDS = 4;

/**
 * Which language to answer in. Sources and earlier answers are often in
 * another language, and the model copies them unless this stands right next
 * to the question. Instructions further away turned out to be ignored.
 */
export function replyLanguage(question: string) {
  const isPlainLatin = !/[^\p{ASCII}\p{P}\p{S}]/u.test(question);
  const isShort = question.trim().split(/\s+/).length < MIN_WORDS;
  return isPlainLatin && isShort
    ? "English, even if the sources or earlier answers are not. Only if the question itself is a word of another language, use that language."
    : "The language the question is written in, even if the sources or earlier answers are not.";
}
