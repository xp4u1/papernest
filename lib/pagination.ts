/**
 * Upper bound for the `page` param. Pages past this are clamped, which caps
 * how many rows a single request can ask the database for.
 */
export const MAX_PAGE = 10;

/**
 * Returns the single value of a URL search param.
 *
 * Next.js gives a repeated param (`?q=a&q=b`) as an array. This takes the
 * first entry so callers never handle the array case themselves.
 *
 * @param value - The raw param as Next.js passes it, or `undefined` if absent.
 * @returns The first value, or `undefined` if the param was absent.
 *
 * @example
 * firstParam(["a", "b"]); // "a"
 * firstParam("a");        // "a"
 * firstParam(undefined);  // undefined
 */
export function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Keeps a page number between 1 and {@link MAX_PAGE}.
 *
 * @param page - The requested page number. Any number is accepted.
 * @returns `page`, raised to 1 if below it and lowered to `MAX_PAGE` if above.
 */
export function clampPage(page: number): number {
  return Math.min(Math.max(page, 1), MAX_PAGE);
}

/**
 * Parses a `page` URL param into a valid page number.
 *
 * A missing, non-numeric, zero or negative value falls back to page 1. A
 * value above {@link MAX_PAGE} is clamped to it.
 *
 * @param value - The page param as a string, or `undefined` if absent.
 * @returns A page number between 1 and {@link MAX_PAGE}.
 *
 * @example
 * parsePage("3");     // 3
 * parsePage("abc");   // 1
 * parsePage("999");   // 10
 */
export function parsePage(value: string | undefined): number {
  return clampPage(Number.parseInt(value ?? "", 10) || 1);
}

/**
 * Tells whether a "load more" link should be shown.
 *
 * Pages stop at {@link MAX_PAGE}, so the last page has no link even when
 * more rows exist. Otherwise the link would point to a page that clamps back
 * to the same one.
 *
 * @param page - The page currently shown, between 1 and {@link MAX_PAGE}.
 * @param hasMore - Whether the query found rows beyond this page.
 * @returns `true` if a link to `page + 1` is useful.
 */
export function hasNextPage(page: number, hasMore: boolean): boolean {
  return hasMore && page < MAX_PAGE;
}

/**
 * One page of results, as returned by {@link takePage}.
 *
 * @typeParam T - The type of `items`. For a list, pass the array type itself.
 */
export type Page<T> = {
  /** The rows to show on this page. */
  items: T;
  /** `true` if at least one more row exists beyond this page. */
  hasMore: boolean;
};

/**
 * Cuts one page out of rows that were fetched with one extra row.
 *
 * The caller queries `limit + 1` rows. The extra row is the only signal that
 * a next page exists, so it is dropped here and never shown.
 *
 * @param rows - The rows returned by the query, which may hold `limit + 1` entries.
 * @param limit - The number of rows that belong on one page.
 * @returns The first `limit` rows as `items`, and whether `rows` had more than `limit`.
 *
 * @example
 * takePage([1, 2, 3], 2); // { items: [1, 2], hasMore: true }
 * takePage([1, 2], 2);    // { items: [1, 2], hasMore: false }
 */
export function takePage<T>(rows: T[], limit: number): Page<T[]> {
  return { items: rows.slice(0, limit), hasMore: rows.length > limit };
}
