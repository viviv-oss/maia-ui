// New in maia-ui, 8 Dec 2026, from Starfield's Records and Scripts pages (the same `matches` in both). Pure.
// matchesAllWords: does the text hold every word of the query, anywhere, in any order, case ignored? An empty query
// matches everything. Pass the fields a person can see; empty and missing ones are skipped.

/** The query's words, lower case. */
export const queryWords = (q: string): string[] => q.toLowerCase().split(/\s+/).filter(Boolean);

export function matchesAllWords(fields: string | readonly (string | null | undefined)[], q: string): boolean {
  const words = queryWords(q);
  if (!words.length) return true;
  const hay = (typeof fields === 'string' ? fields : fields.filter(Boolean).join(' ')).toLowerCase();
  return words.every((w) => hay.includes(w));
}
