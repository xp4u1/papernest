/**
 * Keeps the unsaved book editor form while the moderator creates an author in
 * between. The draft lives in sessionStorage of this tab and is only restored
 * when the author page sends the moderator back with `addAuthor`.
 */

export type BookDraft = {
  values: Record<string, string>;
  authors: { id: number; name: string }[];
  newAuthorNames: string[];
};

const STORAGE_KEY = "papernest.book-editor-draft";

/** Query parameter the author page adds after a successful creation. */
export const ADDED_AUTHOR_PARAM = "addAuthor";

/**
 * Key of a draft: the editor URL without the `addAuthor` parameter, so the
 * page before and after the author creation share one key.
 */
export function draftKey(href: string): string {
  const url = new URL(href, "http://localhost");
  url.searchParams.delete(ADDED_AUTHOR_PARAM);
  return url.pathname + url.search;
}

function readAll(): Record<string, BookDraft> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function writeAll(drafts: Record<string, BookDraft>) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
}

/** Stores the current state of the editor form under `key`. */
export function saveBookDraft(key: string, form: HTMLFormElement) {
  const formData = new FormData(form);
  const values: Record<string, string> = {};
  for (const [name, value] of formData.entries()) {
    if (
      typeof value === "string" &&
      name !== "authorIds" &&
      name !== "newAuthorNames"
    ) {
      values[name] = value;
    }
  }

  const authors = Array.from(
    form.querySelectorAll<HTMLInputElement>('input[name="authorIds"]'),
  ).map((input) => ({
    id: Number(input.value),
    name: input.dataset.name ?? "",
  }));

  const newAuthorNames = Array.from(
    form.querySelectorAll<HTMLInputElement>('input[name="newAuthorNames"]'),
  ).map((input) => input.value);

  writeAll({ ...readAll(), [key]: { values, authors, newAuthorNames } });
}

/** Returns and removes the draft stored under `key`. */
export function takeBookDraft(key: string): BookDraft | null {
  const drafts = readAll();
  const draft = drafts[key] ?? null;
  if (draft) {
    delete drafts[key];
    writeAll(drafts);
  }
  return draft;
}
