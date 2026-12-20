"use server";

import { db } from "@/db";
import { author, book, bookAuthor, editLog } from "@/db/schema";
import { auth } from "@/lib/auth";
import {
  bookFieldsFromRow,
  diffBookFields,
  BookChanges,
  normalizeAuthorNames,
  parseBookForm,
} from "@/lib/book-editor";
import { parseAuthorIds } from "@/lib/events";
import { eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Result of a book action shown to the form. `undefined` means no error;
 * successful saves redirect instead of returning.
 */
export type BookEditorResult = { error: string } | undefined;

/** Transaction handle type, so helpers can run inside the caller's transaction. */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Postgres unique violation (23505), possibly wrapped by drizzle. */
function isUniqueViolation(error: unknown): boolean {
  const code = (error as { code?: string })?.code;
  const causeCode = (error as { cause?: { code?: string } })?.cause?.code;
  return code === "23505" || causeCode === "23505";
}

/** Checks that the request comes from a logged-in user. */
async function requireSignedIn(): Promise<
  { userId: string } | { error: string }
> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.session) {
    return { error: "Du musst eingeloggt sein, um Bücher zu bearbeiten." };
  }
  return { userId: session.user.id };
}

/**
 * Sets the authors of a book from the form. Existing authors come as
 * `authorIds`; authors typed by the moderator come as `newAuthorNames`. A new
 * name reuses an author with exactly that name, otherwise a new author is created.
 *
 * @returns the author names of the book after saving, sorted
 */
async function saveBookAuthors(
  tx: Tx,
  bookId: number,
  formData: FormData,
): Promise<string[]> {
  const existingIds = parseAuthorIds(formData.getAll("authorIds"));
  const newNames = normalizeAuthorNames(formData.getAll("newAuthorNames"));

  const newIds: number[] = [];
  for (const name of newNames) {
    const [sameName] = await tx
      .select({ id: author.id })
      .from(author)
      .where(eq(author.name, name))
      .limit(1);
    if (sameName) {
      newIds.push(sameName.id);
      continue;
    }
    const [created] = await tx
      .insert(author)
      .values({ name })
      .returning({ id: author.id });
    newIds.push(created.id);
  }

  const ids = [...new Set([...existingIds, ...newIds])];
  const found = ids.length
    ? await tx
        .select({ id: author.id, name: author.name })
        .from(author)
        .where(inArray(author.id, ids))
    : [];

  await tx.delete(bookAuthor).where(eq(bookAuthor.bookId, bookId));
  if (found.length > 0) {
    await tx
      .insert(bookAuthor)
      .values(found.map((row) => ({ bookId, authorId: row.id })));
  }

  return found.map((row) => row.name).sort((a, b) => a.localeCompare(b, "de"));
}

/**
 * Creates a book directly from the editor form. Any logged-in user may
 * create books. The creation is recorded in the book's edit history.
 *
 * @param formData editor fields, see {@link parseBookForm}
 * @returns an error message for the form; on success the action redirects to the book
 */
export async function createBook(
  formData: FormData,
): Promise<BookEditorResult> {
  const access = await requireSignedIn();
  if ("error" in access) return access;

  const parsed = parseBookForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  let bookId: number;
  try {
    bookId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(book)
        .values(parsed.fields)
        .returning({ id: book.id });

      const authorNames = await saveBookAuthors(tx, created.id, formData);

      const changes: BookChanges = diffBookFields(null, parsed.fields);
      if (authorNames.length > 0) {
        changes.authors = { from: null, to: authorNames };
      }

      await tx.insert(editLog).values({
        bookId: created.id,
        userId: access.userId,
        kind: "create",
        changes,
      });

      return created.id;
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "Ein Buch mit dieser ISBN existiert bereits." };
    }
    throw error;
  }

  redirect(`/book/${bookId}`);
}

/**
 * Saves the editor form for an existing book. Only the changed fields and
 * authors are written, and each save with changes adds an entry to the edit
 * history. OpenLibrary identifiers and subject lists are not touched here.
 *
 * @param bookId id of the book to edit
 * @param formData editor fields, see {@link parseBookForm}
 * @returns an error message for the form; on success the action redirects to the book
 */
export async function updateBook(
  bookId: number,
  formData: FormData,
): Promise<BookEditorResult> {
  const access = await requireSignedIn();
  if ("error" in access) return access;

  const parsed = parseBookForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  try {
    await db.transaction(async (tx) => {
      const existing = await tx.query.book.findFirst({
        where: eq(book.id, bookId),
        with: { authors: { with: { author: true } } },
      });
      if (!existing) {
        throw new BookNotFoundError();
      }

      const previousNames = existing.authors
        .map((row) => row.author.name)
        .sort((a, b) => a.localeCompare(b, "de"));
      const authorNames = await saveBookAuthors(tx, bookId, formData);

      const changes: BookChanges = diffBookFields(
        bookFieldsFromRow(existing),
        parsed.fields,
      );
      if (JSON.stringify(previousNames) !== JSON.stringify(authorNames)) {
        changes.authors = { from: previousNames, to: authorNames };
      }
      if (Object.keys(changes).length === 0) return;

      await tx.update(book).set(parsed.fields).where(eq(book.id, bookId));

      await tx.insert(editLog).values({
        bookId,
        userId: access.userId,
        changes,
      });
    });
  } catch (error) {
    if (error instanceof BookNotFoundError) {
      return { error: "Buch nicht gefunden." };
    }
    if (isUniqueViolation(error)) {
      return { error: "Ein Buch mit dieser ISBN existiert bereits." };
    }
    throw error;
  }

  redirect(`/book/${bookId}`);
}

/** Thrown inside the update transaction when the book no longer exists; rolls the transaction back. */
class BookNotFoundError extends Error {}
