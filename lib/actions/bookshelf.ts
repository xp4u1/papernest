"use server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { bookshelfEntry, ReadingStatus } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { populateBookByISBN } from "@/lib/library";
import { isValidISBN } from "@/lib/utils";
import { createPageActivity, createStatusActivity } from "../activity";
import { addXp, xpForPages, XP_REWARDS } from "@/lib/xp";

/**
 * Adds a book to the logged-in user's bookshelf and records a status activity.
 * Grants XP for adding the book, and more if it is added as completed.
 *
 * @returns `{ success: true }`, or an error if not logged in or the book is already on the shelf
 */
export async function addToBookshelf(bookId: number, status: ReadingStatus) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const userId = session.user.id;

  const existing = await db.query.bookshelfEntry.findFirst({
    where: (fields) =>
      and(eq(fields.userId, userId), eq(fields.bookId, bookId)),
  });

  if (existing) {
    return {
      success: false,
      error: "Das Buch ist bereits in deinem Bücherregal",
    };
  }

  await db.insert(bookshelfEntry).values({
    userId,
    bookId,
    status,
  });

  await createStatusActivity(userId, bookId, status);

  await addXp(userId, XP_REWARDS.bookAdded);
  if (status === "completed") {
    await addXp(userId, XP_REWARDS.bookCompleted);
  }

  return { success: true };
}

/**
 * Removes one of the logged-in user's own bookshelf entries.
 *
 * @param entryId id of the bookshelf entry (not the book)
 * @returns `{ success: true }`, or an error if not logged in or the entry is not the user's
 */
export async function removeFromBookshelf(
  entryId: number,
): Promise<{ success: true } | { success: false; error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const userId = session.user.id;

  const existing = await db.query.bookshelfEntry.findFirst({
    where: (fields) => and(eq(fields.id, entryId), eq(fields.userId, userId)),
  });

  if (!existing) {
    return { success: false, error: "Eintrag nicht gefunden" };
  }

  await db.delete(bookshelfEntry).where(eq(bookshelfEntry.id, entryId));

  return { success: true };
}

/**
 * Changes the reading status of one of the user's bookshelf entries and records
 * a status activity. Grants the completion XP only on the first switch to "completed".
 *
 * @param entryId id of the bookshelf entry (not the book)
 * @returns `{ success: true }`, or an error if not logged in or the entry is not the user's
 */
export async function updateReadingStatus(
  entryId: number,
  status: ReadingStatus,
): Promise<{ success: true } | { success: false; error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const userId = session.user.id;

  const existing = await db.query.bookshelfEntry.findFirst({
    where: (fields) => and(eq(fields.id, entryId), eq(fields.userId, userId)),
  });

  if (!existing) {
    return { success: false, error: "Eintrag nicht gefunden" };
  }

  await db
    .update(bookshelfEntry)
    .set({ status })
    .where(eq(bookshelfEntry.id, entryId));

  await createStatusActivity(userId, existing.bookId, status);

  if (status === "completed" && existing.status !== "completed") {
    await addXp(userId, XP_REWARDS.bookCompleted);
  }

  return { success: true };
}

/**
 * Looks up a book by ISBN in the external library data. Hyphens and spaces are
 * stripped before validation.
 *
 * @param isbn the ISBN as typed by the user (ISBN-10 or ISBN-13)
 * @returns the populated book data, or a German error message if the ISBN is
 *   invalid or no book was found
 */
export async function searchBookByISBN(
  isbn: string,
): Promise<
  | { success: true; data: Awaited<ReturnType<typeof populateBookByISBN>> }
  | { success: false; error: string }
> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const cleanISBN = isbn.replace(/[-\s]/g, "");

  if (!isValidISBN(cleanISBN)) {
    return { success: false, error: "Ungültige ISBN" };
  }

  try {
    const book = await populateBookByISBN(cleanISBN);
    return { success: true, data: book };
  } catch {
    return { success: false, error: "Buch nicht gefunden" };
  }
}

/**
 * Stores the current page of one of the user's bookshelf entries. Records a
 * page activity and grants XP for the pages read since the last update.
 *
 * @param entryId id of the bookshelf entry (not the book)
 * @param currentPage the new page the user has reached
 * @returns `{ success: true }`, or an error if not logged in or the entry is not the user's
 */
export async function updateCurrentPage(
  entryId: number,
  currentPage: number,
): Promise<{ success: true } | { success: false; error: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const existing = await db.query.bookshelfEntry.findFirst({
    where: (fields) =>
      and(eq(fields.id, entryId), eq(fields.userId, session.user.id)),
  });

  if (!existing) return { success: false, error: "Eintrag nicht gefunden" };

  await db
    .update(bookshelfEntry)
    .set({ currentPage })
    .where(eq(bookshelfEntry.id, entryId));

  await createPageActivity(
    session.user.id,
    existing.bookId,
    existing.currentPage,
    currentPage,
  );

  await addXp(session.user.id, xpForPages(existing.currentPage, currentPage));

  return { success: true };
}
