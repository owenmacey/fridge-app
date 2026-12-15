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

/**
 * Like filterSuggestions, but the user's own past names come first.
 * `history` is already ranked (most bought first, see rankPastNames), and
 * that order is kept, except that names starting with the query still
 * beat later-word matches. Built-in names fill the remaining spots, and a
 * name that differs only in capitals is shown once.
 */
export function filterSuggestionsWithHistory(
  history: readonly string[],
  options: readonly string[],
  query: string,
  limit = 8,
): string[] {
  const own = history
    .map((option) => ({ option, start: findMatchStart(option, query) }))
    .filter(({ start }) => start !== -1)
    // Array sort is stable, so equal entries keep their ranked order.
    .sort((a, b) => Number(a.start !== 0) - Number(b.start !== 0))
    .map(({ option }) => option);

  const result: string[] = [];
  const seen = new Set<string>();
  for (const option of [...own, ...filterSuggestions(options, query, Infinity)]) {
    const key = option.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(option);
    if (result.length === limit) break;
  }
  return result;
}

/**
 * Turns the user's past items into suggestion names: one per name
 * (ignoring capitals and extra spaces), most often added first, ties
 * broken by the most recent. Each shows the way it was last typed.
 * `rows` must be newest first.
 */
export function rankPastNames(
  rows: readonly { name: string }[],
  limit = 200,
): string[] {
  const counts = new Map<string, { name: string; count: number; order: number }>();
  rows.forEach(({ name }, order) => {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return;
    const key = clean.toLowerCase();
    const entry = counts.get(key);
    if (entry) entry.count += 1;
    else counts.set(key, { name: clean, count: 1, order });
  });
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.order - b.order)
    .slice(0, limit)
    .map(({ name }) => name);
}
