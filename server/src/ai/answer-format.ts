/**
 * Tidies a model answer for display and speech. Plans and routines read best
 * one item per line, but models do not always add the line breaks they were
 * asked for, so labelled items ("Morning: …", "रात: …") that follow a
 * finished sentence are moved onto their own lines.
 */

/** A sentence end, then a short label of up to ~3 words and a colon. */
const LABEL_BREAK = /(?<=[.!?।])\s+(?=[\p{L}\p{M}][\p{L}\p{M}\d ]{0,24}:\s)/gu;
/** One label in passing is just prose ("Remember this: …"); a list has several. */
const MIN_LABELS_FOR_LIST = 2;

export function formatAnswer(answer: string): string {
  const tidy = answer
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
  const labels = tidy.match(LABEL_BREAK)?.length ?? 0;
  return labels >= MIN_LABELS_FOR_LIST ? tidy.replace(LABEL_BREAK, '\n') : tidy;
}
