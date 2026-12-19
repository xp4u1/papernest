import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { DateTime } from "luxon";

/**
 * Joins class names, resolving conflicting Tailwind classes so the last one wins.
 *
 * @param inputs class names, arrays or conditional objects, as accepted by `clsx`
 * @returns the merged class string
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Returns a localized relative time string for the given date.
 * @param date Date to format.
 * @returns Relative timestamp (for example, "vor 2 Stunden") or `null`.
 */
export function relativeTimestamp(date: Date): string | null {
  return DateTime.fromJSDate(date).toRelative({
    locale: "de-DE",
    style: "long",
  });
}

/**
 * Tests if a text is a valid ISBN
 * (checks only the number of digits)
 * @param text ISBN-10 or ISBN-13
 * @returns true if valid ISBN
 */
export function isValidISBN(text: string): boolean {
  return /^(?:\d{10}|\d{13})$/.test(text);
}

/** Cover resolution: small, medium or large, as OpenLibrary names them. */
export type CoverSize = "S" | "M" | "L";

/**
 * Builds the OpenLibrary cover link for a cover id. Only used by the
 * OpenLibrary import, which prefills the cover links of a book.
 * @param coverId OpenLibrary cover id
 * @param size resolution for the image
 * @returns OpenLibrary cover url
 */
export function openlibraryCoverUrl(coverId: number | string, size: CoverSize) {
  return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
}
