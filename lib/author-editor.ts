import type { Author } from "@/db/schema";
import { MAX_AUTHOR_NAME_LENGTH, parseList } from "./book-editor";
import { ADDED_AUTHOR_PARAM } from "./book-editor-draft";

/** The metadata a community moderator can edit on an author. */
export type AuthorFields = {
  name: string;
  aliases: string[];
  bio: string | null;
  birthDate: string | null;
  deathDate: string | null;
};

/** Name of one editable author field, e.g. for diffs and form labels. */
export type AuthorFieldName = keyof AuthorFields;

/** Field names in form order. */
export const AUTHOR_FIELD_NAMES: AuthorFieldName[] = [
  "name",
  "aliases",
  "bio",
  "birthDate",
  "deathDate",
];

/** Longest accepted date text, e.g. "1883-07-03" or "1883". */
export const MAX_DATE_LENGTH = 40;

/** Values as shown in the author form: every field is a string. */
export type AuthorFormValues = Record<AuthorFieldName, string>;

/** Outcome of {@link parseAuthorForm}: cleaned fields, or a German error message. */
export type AuthorParseResult =
  | { ok: true; fields: AuthorFields }
  | { ok: false; error: string };

/** Trims a form value; blank values become `null`. */
function optionalText(value: string | null): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

/** Picks the editor fields from a stored author row. */
export function authorFieldsFromRow(row: Author): AuthorFields {
  return {
    name: row.name,
    aliases: row.aliases ?? [],
    bio: row.bio,
    birthDate: row.birthDate,
    deathDate: row.deathDate,
  };
}

/**
 * Converts stored fields into form values. Aliases are shown comma-separated.
 * @param fields stored author fields, or `null` for an empty form
 */
export function toAuthorFormValues(
  fields: AuthorFields | null,
): AuthorFormValues {
  const text = (value: string | null | undefined) => value ?? "";
  return {
    name: text(fields?.name),
    aliases: (fields?.aliases ?? []).join(", "),
    bio: text(fields?.bio),
    birthDate: text(fields?.birthDate),
    deathDate: text(fields?.deathDate),
  };
}

/**
 * Validates the submitted author form. Only the name is required.
 * @param formData form values, one entry per field name
 * @returns the cleaned fields, or the first error as a German message
 */
export function parseAuthorForm(formData: FormData): AuthorParseResult {
  const raw = (name: string) => formData.get(name)?.toString() ?? null;

  const name = optionalText(raw("name"));
  if (!name) {
    return { ok: false, error: "Bitte gib einen Namen ein." };
  }
  if (name.length > MAX_AUTHOR_NAME_LENGTH) {
    return {
      ok: false,
      error: `Der Name darf höchstens ${MAX_AUTHOR_NAME_LENGTH} Zeichen lang sein.`,
    };
  }

  const birthDate = optionalText(raw("birthDate"));
  const deathDate = optionalText(raw("deathDate"));
  for (const [label, value] of [
    ["Geburtsdatum", birthDate],
    ["Sterbedatum", deathDate],
  ] as const) {
    if (value !== null && value.length > MAX_DATE_LENGTH) {
      return {
        ok: false,
        error: `${label}: höchstens ${MAX_DATE_LENGTH} Zeichen.`,
      };
    }
  }

  return {
    ok: true,
    fields: {
      name,
      aliases: parseList(raw("aliases")),
      bio: optionalText(raw("bio")),
      birthDate,
      deathDate,
    },
  };
}

/**
 * Tells whether a return address is a book editor page of this app, so that
 * an author creation can only send the moderator back to the book editor.
 */
export function isSafeReturnTo(value: string): boolean {
  return value.startsWith("/book/") && !value.startsWith("//");
}

/**
 * Address of the book editor an author should be handed back to: the editor
 * address with `addAuthor=<id>` added, so the editor restores its draft and
 * selects the author.
 *
 * @param returnTo book editor address from the `returnTo` parameter, may be missing
 * @param authorId id of the author to hand back
 * @returns the address, or `null` if `returnTo` is missing or not a book editor address
 */
export function bookEditorReturnHref(
  returnTo: string | null | undefined,
  authorId: number,
): string | null {
  if (!returnTo || !isSafeReturnTo(returnTo)) return null;
  const url = new URL(returnTo, "http://localhost");
  url.searchParams.set(ADDED_AUTHOR_PARAM, String(authorId));
  return url.pathname + url.search;
}
