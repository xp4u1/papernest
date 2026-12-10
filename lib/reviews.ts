/** Lowest and highest allowed star rating of a review. */
export const MIN_RATING = 1;
export const MAX_RATING = 5;

/**
 * Parses the submitted star rating.
 *
 * @param value - Raw form value, e.g. `"4"` from a radio group.
 * @returns The rating as an integer from 1 to 5, or `null` if it is missing or out of range.
 */
export function parseRating(value: string | undefined | null): number | null {
  if (!value) return null;
  const rating = Number(value.trim());
  return Number.isInteger(rating) &&
    rating >= MIN_RATING &&
    rating <= MAX_RATING
    ? rating
    : null;
}
