/** Lowest allowed star rating of a review. */
export const MIN_RATING = 1;
/** Highest allowed star rating of a review. */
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

/** The editable fields of a review, as validated from the form. */
export type ReviewFields = {
  title: string;
  content: string;
  rating: number;
  hasSpoiler: boolean;
};

/**
 * Validates the fields shared by the review editor and the review edit form.
 *
 * @param formData - Fields `title`, `content`, `rating` (1 to 5) and optionally `spoiler` (a checkbox).
 * @returns The trimmed fields, or an error message in German for the form.
 */
export function parseReviewFields(
  formData: FormData,
): { error: string } | ReviewFields {
  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const rating = parseRating(formData.get("rating")?.toString());

  if (!title) {
    return { error: "Bitte gib einen Titel ein." };
  }

  if (!content) {
    return { error: "Bitte gib einen Rezensionstext ein." };
  }

  if (rating === null) {
    return { error: "Bitte wähle eine Bewertung von 1 bis 5 Sternen." };
  }

  return {
    title,
    content,
    rating,
    hasSpoiler: formData.get("spoiler") === "on",
  };
}
