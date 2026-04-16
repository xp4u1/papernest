"use server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { userLib, readingStatusEnum } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";

type ReadingStatus = (typeof readingStatusEnum.enumValues)[number];

export async function addBookToLibrary(bookId: number, status: ReadingStatus) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const userId = session.user.id;

  const existing = await db.query.userLib.findFirst({
    where: (fields) =>
      and(eq(fields.userId, userId), eq(fields.bookId, bookId)),
  });

  if (existing) {
    return { success: false, error: "Buch bereits in deiner Bibliothek" };
  }

  await db.insert(userLib).values({
    userId,
    bookId,
    status,
  });

  return { success: true };
}

export async function getUserLibrary() {
  // TODO: remove this before commit
  const userId = "testuser1";

  const entries = await db.query.userLib.findMany({
    where: (fields) => eq(fields.userId, userId),
    with: {
      book: {
        with: {
          authors: {
            with: {
              author: true,
            },
          },
        },
      },
    },
  });

  return { success: true, data: entries };
}

export async function removeBookFromLibrary(
  entryId: number,
): Promise<{ success: true } | { success: false; error: string }> {
  // TODO: remove this before commit
  const userId = "testuser1";

  const existing = await db.query.userLib.findFirst({
    where: (fields) => and(eq(fields.id, entryId), eq(fields.userId, userId)),
  });

  if (!existing) {
    return { success: false, error: "Eintrag nicht gefunden" };
  }

  await db.delete(userLib).where(eq(userLib.id, entryId));

  return { success: true };
}

export async function updateReadingStatus(
  entryId: number,
  status: ReadingStatus,
): Promise<{ success: true } | { success: false; error: string }> {
  // TODO: remove this before commit
  const userId = "testuser1";

  const existing = await db.query.userLib.findFirst({
    where: (fields) => and(eq(fields.id, entryId), eq(fields.userId, userId)),
  });

  if (!existing) {
    return { success: false, error: "Eintrag nicht gefunden" };
  }

  await db.update(userLib).set({ status }).where(eq(userLib.id, entryId));

  return { success: true };
}
