import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { DateTime } from "luxon";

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
