import type { Book } from "@/db/schema";
import { diffFields } from "./changelog";
import { isValidISBN } from "./utils";

/**
 * The metadata a community moderator can edit on a book. This is our own
 * shape; OpenLibrary data only prefills these values in the editor.
 */
export type BookFields = {
  title: string;
  description: string | null;
  series: string | null;
  seriesPosition: number | null;
  subjects: string[];
  subjectPeople: string[];
  subjectPlaces: string[];
  subjectTimes: string[];
  isbn10: string | null;
  isbn13: string | null;
  publishedDate: string | null;
  pages: number | null;
  physicalFormat: string | null;
  language: string | null;
  publishers: string[];
  coverSmallUrl: string | null;
  coverMediumUrl: string | null;
  coverLargeUrl: string | null;
};

/** Name of one editable book field, e.g. for diffs and form labels. */
export type BookFieldName = keyof BookFields;

/** Field names in form order. */
export const BOOK_FIELD_NAMES: BookFieldName[] = [
  "title",
  "description",
  "series",
  "seriesPosition",
  "subjects",
  "subjectPeople",
  "subjectPlaces",
  "subjectTimes",
  "isbn10",
  "isbn13",
  "publishedDate",
  "pages",
  "physicalFormat",
  "language",
  "publishers",
  "coverSmallUrl",
  "coverMediumUrl",
  "coverLargeUrl",
];

/** Values as shown in the editor form: every field is a string. */
export type BookFormValues = Record<BookFieldName, string>;

/** Changed fields of a book. `authors` lists author names, as they are not a plain column. */
export type BookChanges = Partial<
  Record<BookFieldName | "authors", { from: unknown; to: unknown }>
>;

/** Longest author name accepted by the editor. */
export const MAX_AUTHOR_NAME_LENGTH = 200;

/**
 * Cleans the names of new authors from the form: trims, drops blanks and
 * duplicates, and caps the length.
 */
export function normalizeAuthorNames(values: FormDataEntryValue[]): string[] {
  const names = values
    .map((value) => String(value).trim().slice(0, MAX_AUTHOR_NAME_LENGTH))
    .filter((name) => name !== "");
  return [...new Set(names)];
}

/** Outcome of {@link parseBookForm}: cleaned fields, or a German error message. */
export type ParseResult =
  | { ok: true; fields: BookFields }
  | { ok: false; error: string };

/** Tests if a value is an absolute https link. */
export function isValidCoverUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** Picks the editor fields from a stored book row. */
export function bookFieldsFromRow(row: Book): BookFields {
  return {
    title: row.title,
    description: row.description,
    series: row.series,
    seriesPosition: row.seriesPosition,
    subjects: row.subjects ?? [],
    subjectPeople: row.subjectPeople ?? [],
    subjectPlaces: row.subjectPlaces ?? [],
    subjectTimes: row.subjectTimes ?? [],
    isbn10: row.isbn10,
    isbn13: row.isbn13,
    publishedDate: row.publishedDate,
    pages: row.pages,
    physicalFormat: row.physicalFormat,
    language: row.language,
    publishers: row.publishers ?? [],
    coverSmallUrl: row.coverSmallUrl,
    coverMediumUrl: row.coverMediumUrl,
    coverLargeUrl: row.coverLargeUrl,
  };
}

/** Trims a form value; blank values become `null`. */
function optionalText(value: string | null): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/** Splits a comma-separated list, dropping blanks and duplicates. */
export function parseList(value: string | null): string[] {
  const items = (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "");
  return [...new Set(items)];
}

/**
 * Converts stored fields into form values. Lists are shown comma-separated.
 * @param fields stored book fields, or `null` for an empty form
 */
export function toFormValues(fields: BookFields | null): BookFormValues {
  const text = (value: string | null | undefined) => value ?? "";
  return {
    title: text(fields?.title),
    description: text(fields?.description),
    series: text(fields?.series),
    seriesPosition:
      fields?.seriesPosition == null ? "" : String(fields.seriesPosition),
    subjects: (fields?.subjects ?? []).join(", "),
    subjectPeople: (fields?.subjectPeople ?? []).join(", "),
    subjectPlaces: (fields?.subjectPlaces ?? []).join(", "),
    subjectTimes: (fields?.subjectTimes ?? []).join(", "),
    isbn10: text(fields?.isbn10),
    isbn13: text(fields?.isbn13),
    publishedDate: text(fields?.publishedDate),
    pages: fields?.pages == null ? "" : String(fields.pages),
    physicalFormat: text(fields?.physicalFormat),
    language: text(fields?.language),
    publishers: (fields?.publishers ?? []).join(", "),
    coverSmallUrl: text(fields?.coverSmallUrl),
    coverMediumUrl: text(fields?.coverMediumUrl),
    coverLargeUrl: text(fields?.coverLargeUrl),
  };
}

/**
 * Validates the submitted editor form. Only the title is required; every
 * other field may stay empty.
 * @param formData form values, one entry per field name
 * @returns the cleaned fields, or the first error as a German message
 */
export function parseBookForm(formData: FormData): ParseResult {
  const raw = (name: string) => formData.get(name)?.toString() ?? null;

  const title = optionalText(raw("title"));
  if (!title) {
    return { ok: false, error: "Bitte gib einen Titel ein." };
  }

  const isbn10 = optionalText(raw("isbn10"));
  if (isbn10 && !(isValidISBN(isbn10) && isbn10.length === 10)) {
    return { ok: false, error: "Die ISBN-10 ist ungültig." };
  }

  const isbn13 = optionalText(raw("isbn13"));
  if (isbn13 && !(isValidISBN(isbn13) && isbn13.length === 13)) {
    return { ok: false, error: "Die ISBN-13 ist ungültig." };
  }

  const pagesText = optionalText(raw("pages"));
  let pages: number | null = null;
  if (pagesText !== null) {
    if (!/^\d+$/.test(pagesText)) {
      return { ok: false, error: "Die Seitenzahl muss eine ganze Zahl sein." };
    }
    pages = Number(pagesText);
  }

  const series = optionalText(raw("series"));
  const seriesPositionText = optionalText(raw("seriesPosition"));
  let seriesPosition: number | null = null;
  if (seriesPositionText !== null) {
    // Accepts "3" and "1,5" (German decimal comma) as well as "1.5".
    if (!/^\d+([.,]\d+)?$/.test(seriesPositionText)) {
      return {
        ok: false,
        error:
          "Die Position in der Reihe muss eine Zahl sein, z. B. 3 oder 1,5.",
      };
    }
    seriesPosition = Number(seriesPositionText.replace(",", "."));
    if (series === null) {
      return {
        ok: false,
        error: "Bitte gib eine Reihe an, bevor du eine Position setzt.",
      };
    }
  }

  const coverFields = [
    ["coverSmallUrl", "Cover (klein)"],
    ["coverMediumUrl", "Cover (mittel)"],
    ["coverLargeUrl", "Cover (groß)"],
  ] as const;
  const covers: Record<(typeof coverFields)[number][0], string | null> = {
    coverSmallUrl: null,
    coverMediumUrl: null,
    coverLargeUrl: null,
  };
  for (const [name, label] of coverFields) {
    const url = optionalText(raw(name));
    if (url !== null && !isValidCoverUrl(url)) {
      return {
        ok: false,
        error: `${label}: Bitte gib einen https-Link an.`,
      };
    }
    covers[name] = url;
  }

  return {
    ok: true,
    fields: {
      title,
      description: optionalText(raw("description")),
      series,
      seriesPosition,
      subjects: parseList(raw("subjects")),
      subjectPeople: parseList(raw("subjectPeople")),
      subjectPlaces: parseList(raw("subjectPlaces")),
      subjectTimes: parseList(raw("subjectTimes")),
      isbn10,
      isbn13,
      publishedDate: optionalText(raw("publishedDate")),
      pages,
      physicalFormat: optionalText(raw("physicalFormat")),
      language: optionalText(raw("language")),
      publishers: parseList(raw("publishers")),
      ...covers,
    },
  };
}

/**
 * Compares stored and submitted book fields, see {@link diffFields}.
 * @param before stored fields, or `null` when the book is created
 * @param after submitted fields
 * @returns the changed fields with their old and new values
 */
export function diffBookFields(
  before: BookFields | null,
  after: BookFields,
): BookChanges {
  return diffFields(before, after, BOOK_FIELD_NAMES);
}
