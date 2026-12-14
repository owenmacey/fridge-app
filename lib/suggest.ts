// Matching for the autocomplete dropdowns. Pure functions, so they're easy
// to test and run the same on the server and in the browser.

/**
 * Where `query` matches the start of a word in `option`, or -1.
 * "chi" matches "chicken thighs" (at 0) and "ground chicken" (at 7),
 * but not "zucchini", where "chi" is in the middle of a word.
 */
export function findMatchStart(option: string, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return -1;

  const text = option.toLowerCase();
  let i = text.indexOf(q);
  while (i !== -1) {
    if (i === 0 || text[i - 1] === " ") return i;
    i = text.indexOf(q, i + 1);
  }
  return -1;
}

/**
 * The options to show for what the user has typed so far: nothing for an
 * empty query, names that START with the query first, then names with a
 * later word that starts with it, each group alphabetical.
 */
export function filterSuggestions(
  options: readonly string[],
  query: string,
  limit = 8,
): string[] {
  return options
    .map((option) => ({ option, start: findMatchStart(option, query) }))
    .filter(({ start }) => start !== -1)
    .sort(
      (a, b) =>
        Number(a.start !== 0) - Number(b.start !== 0) ||
        a.option.localeCompare(b.option),
    )
    .slice(0, limit)
    .map(({ option }) => option);
}
