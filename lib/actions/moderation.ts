"use server";

/**
 * Server actions of the moderation feed: approving an edit and reverting it.
 * Both are restricted to community moderators.
 *
 * A revert writes the old values back and adds its own changelog entry, so the
 * reversal stays visible. The original entry is marked as reverted.
 */

import { db } from "@/db";
import { author, book, bookAuthor, editLog } from "@/db/schema";
import type { FieldChanges } from "@/lib/changelog";
import { auth } from "@/lib/auth";
import { authorFieldsFromRow } from "@/lib/author-editor";
import { bookFieldsFromRow } from "@/lib/book-editor";
import { isCommunityMod } from "@/lib/community-mod";
import {
  invertChanges,
  revertBlocker,
  sortedNames,
  staleFields,
} from "@/lib/moderation";
import { and, eq, inArray } from "drizzle-orm";
import { headers } from "next/headers";

/** Result of a moderation action; `{ error }` is a German message for the user. */
export type ModerationResult = { error: string } | { success: true };

/** Transaction handle type, so helpers can run inside the caller's transaction. */
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** A rule was broken; the message is shown to the moderator. */
class ModerationError extends Error {}

/**
 * Checks that the request comes from a logged-in community moderator.
 *
 * @returns the id of the moderator, or an error message
 */
async function requireCommunityMod(): Promise<
  { userId: string } | { error: string }
> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.session) {
    return { error: "Du musst eingeloggt sein." };
  }
  if (!(await isCommunityMod(session.user.id))) {
    return { error: "Nur Community-Mods können Änderungen prüfen." };
  }
  return { userId: session.user.id };
}

/**
 * Marks an open edit as approved. Edits that are already approved or reverted
 * cannot be approved again.
 *
 * @param editId id of the edit log entry
 * @returns `{ success: true }`, or an error message
 */
export async function approveEdit(editId: number): Promise<ModerationResult> {
  const access = await requireCommunityMod();
  if ("error" in access) return access;

  const updated = await db
    .update(editLog)
    .set({
      status: "approved",
      reviewedByUserId: access.userId,
      reviewedAt: new Date(),
    })
    .where(and(eq(editLog.id, editId), eq(editLog.status, "pending")))
    .returning({ id: editLog.id });

  if (updated.length === 0) {
    return { error: "Diese Änderung ist nicht mehr offen." };
  }
  return { success: true };
}

/**
 * Reverts an edit: each changed field gets its old value back, and author
 * changes are restored by name. The revert is refused if the record was changed
 * again after the edit, so later work is never overwritten. Creations cannot
 * be reverted.
 *
 * @param editId id of the edit log entry to revert
 * @returns `{ success: true }`, or an error message
 */
export async function revertEdit(editId: number): Promise<ModerationResult> {
  const access = await requireCommunityMod();
  if ("error" in access) return access;

  try {
    await db.transaction(async (tx) => {
      const entry = await tx.query.editLog.findFirst({
        where: eq(editLog.id, editId),
      });
      if (!entry) throw new ModerationError("Änderung nicht gefunden.");

      const blocker = revertBlocker(entry);
      if (blocker) throw new ModerationError(blocker);

      const changes = entry.changes as FieldChanges;
      if (entry.bookId !== null) {
        await revertBook(tx, entry.bookId, changes);
      } else if (entry.authorId !== null) {
        await revertAuthor(tx, entry.authorId, changes);
      }

      const now = new Date();
      await tx
        .update(editLog)
        .set({
          status: "reverted",
          reviewedByUserId: access.userId,
          reviewedAt: now,
        })
        .where(eq(editLog.id, entry.id));

      await tx.insert(editLog).values({
        bookId: entry.bookId,
        authorId: entry.authorId,
        userId: access.userId,
        kind: "update",
        status: "approved",
        reviewedByUserId: access.userId,
        reviewedAt: now,
        changes: invertChanges(changes),
      });
    });
  } catch (error) {
    if (error instanceof ModerationError) return { error: error.message };
    throw error;
  }

  return { success: true };
}

/** Restores the changed fields of a book, including its author list. */
async function revertBook(tx: Tx, bookId: number, changes: FieldChanges) {
  const current = await tx.query.book.findFirst({
    where: eq(book.id, bookId),
    with: { authors: { with: { author: true } } },
  });
  if (!current) throw new ModerationError("Buch nicht gefunden.");

  const currentValues: Record<string, unknown> = {
    ...bookFieldsFromRow(current),
    authors: sortedNames(current.authors.map((row) => row.author.name)),
  };
  if (staleFields(changes, currentValues)) {
    throw new ModerationError(
      "Seit dieser Änderung wurde weiter bearbeitet. Zurücksetzen ist nicht mehr möglich.",
    );
  }

  const { authors: authorChange, ...fieldChanges } = changes;
  const restore = Object.fromEntries(
    Object.entries(fieldChanges).map(([field, change]) => [field, change.from]),
  );
  if (Object.keys(restore).length > 0) {
    await tx
      .update(book)
      .set(restore as Partial<typeof book.$inferInsert>)
      .where(eq(book.id, bookId));
  }

  if (authorChange) {
    const names = authorChange.from as string[];
    const rows = names.length
      ? await tx
          .select({ id: author.id, name: author.name })
          .from(author)
          .where(inArray(author.name, names))
      : [];
    const missing = names.find(
      (name) => !rows.some((row) => row.name === name),
    );
    if (missing !== undefined) {
      throw new ModerationError(`Autor „${missing}“ existiert nicht mehr.`);
    }

    await tx.delete(bookAuthor).where(eq(bookAuthor.bookId, bookId));
    if (rows.length > 0) {
      await tx
        .insert(bookAuthor)
        .values(rows.map((row) => ({ bookId, authorId: row.id })));
    }
  }
}

/** Restores the changed fields of an author. */
async function revertAuthor(tx: Tx, authorId: number, changes: FieldChanges) {
  const current = await tx.query.author.findFirst({
    where: eq(author.id, authorId),
  });
  if (!current) throw new ModerationError("Autor nicht gefunden.");

  if (staleFields(changes, authorFieldsFromRow(current))) {
    throw new ModerationError(
      "Seit dieser Änderung wurde weiter bearbeitet. Zurücksetzen ist nicht mehr möglich.",
    );
  }

  const restore = Object.fromEntries(
    Object.entries(changes).map(([field, change]) => [field, change.from]),
  );
  await tx
    .update(author)
    .set(restore as Partial<typeof author.$inferInsert>)
    .where(eq(author.id, authorId));
}
