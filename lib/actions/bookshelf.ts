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

export async function searchBookByISBN(
  isbn: string,
): Promise<
  | { success: true; data: Awaited<ReturnType<typeof populateBookByISBN>> }
  | { success: false; error: string }
> {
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

export async function updateOwned(
  entryId: number,
  owned: boolean,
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
    .set({ owned })
    .where(eq(bookshelfEntry.id, entryId));

  return { success: true };
}
