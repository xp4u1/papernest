/**
 * Generic change tracking for books and authors: computes which fields changed
 * and formats the stored changes for display.
 */

/** Changed fields of one record: field name to its old and new value. */
export type FieldChanges = Record<string, { from: unknown; to: unknown }>;

/** True for values that count as "no value": null, undefined, "" and [] */
function isEmptyValue(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  );
}

/**
 * Compares the given fields of two versions of a record.
 *
 * Arrays are compared by content. When `before` is `null` (a new record), only
 * non-empty fields are reported, each as changed from `null`.
 *
 * @param before stored version, or `null` when the record is created
 * @param after submitted version
 * @param names the fields to compare
 * @returns only the changed fields with their old and new values
 */
export function diffFields<T extends object>(
  before: T | null,
  after: T,
  names: readonly (keyof T & string)[],
): FieldChanges {
  const changes: FieldChanges = {};
  for (const name of names) {
    const from = before ? before[name] : null;
    const to = after[name];
    if (before === null && isEmptyValue(to)) continue;
    if (JSON.stringify(from) !== JSON.stringify(to)) {
      changes[name] = { from, to };
    }
  }
  return changes;
}

/** German labels of all editable fields, used when a changelog is shown. */
export const FIELD_LABELS: Record<string, string> = {
  title: "Titel",
  description: "Beschreibung",
  series: "Reihe",
  seriesPosition: "Position in der Reihe",
  subjects: "Themen / Tags",
  subjectPeople: "Personen",
  subjectPlaces: "Orte",
  subjectTimes: "Zeiten",
  isbn10: "ISBN-10",
  isbn13: "ISBN-13",
  publishedDate: "Erscheinungsdatum",
  pages: "Seitenzahl",
  physicalFormat: "Format",
  language: "Sprache",
  publishers: "Verlage",
  coverSmallUrl: "Cover klein",
  coverMediumUrl: "Cover mittel",
  coverLargeUrl: "Cover groß",
  name: "Name",
  aliases: "Weitere Namen",
  bio: "Biografie",
  birthDate: "Geburtsdatum",
  deathDate: "Sterbedatum",
  authors: "Autoren",
};

/**
 * Formats one stored value for display in a changelog.
 * @returns the text, or "—" for empty values
 */
export function formatChangeValue(value: unknown): string {
  if (isEmptyValue(value)) return "—";
  if (Array.isArray(value)) return value.join(", ");
  return String(value);
}
