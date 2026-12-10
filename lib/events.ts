import { DateTime } from "luxon";

/** Time zone in which event dates are entered and displayed. */
export const EVENT_TIME_ZONE = "Europe/Berlin";

/**
 * Parses the value of a `datetime-local` input, interpreted in {@link EVENT_TIME_ZONE}.
 *
 * @param value - A string like `"2026-12-20T19:30"`.
 * @returns The parsed date, or `null` if the value is empty or not a valid date.
 */
export function parseEventDate(value: string | undefined | null): Date | null {
  if (!value) return null;
  const parsed = DateTime.fromISO(value, { zone: EVENT_TIME_ZONE });
  return parsed.isValid ? parsed.toJSDate() : null;
}

/**
 * Formats an event date for display, e.g. `"20.12.2026, 19:30 Uhr"`.
 *
 * @param date - The stored event start.
 * @returns A German, human-readable date and time in {@link EVENT_TIME_ZONE}.
 */
export function formatEventDate(date: Date): string {
  return DateTime.fromJSDate(date)
    .setZone(EVENT_TIME_ZONE)
    .setLocale("de-DE")
    .toFormat("dd.MM.yyyy, HH:mm 'Uhr'");
}

/**
 * Formats only the day of an event, e.g. `"20.12.2026"`.
 *
 * @param date - The stored event start.
 * @returns The German date in {@link EVENT_TIME_ZONE}, without the time.
 */
export function formatEventDay(date: Date): string {
  return DateTime.fromJSDate(date)
    .setZone(EVENT_TIME_ZONE)
    .setLocale("de-DE")
    .toFormat("dd.MM.yyyy");
}

/**
 * Turns submitted author ids into unique positive integers, dropping anything invalid.
 *
 * @param values - Raw form values, e.g. from `formData.getAll("authorIds")`.
 * @returns The distinct valid author ids in their original order.
 */
export function parseAuthorIds(values: FormDataEntryValue[]): number[] {
  const ids = values.map((value) => Number(String(value).trim()));
  const valid = ids.filter((id) => Number.isInteger(id) && id > 0);
  return [...new Set(valid)];
}
