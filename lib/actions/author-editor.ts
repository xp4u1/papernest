"use server";

/**
 * Server actions for creating and editing authors by hand.
 *
 * Both actions are restricted to community moderators and validate their input
 * with {@link parseAuthorForm} before writing. Author names must be unique in
 * the app, because the author picker in the book editor matches on names.
 */

import { db } from "@/db";
import { author, editLog } from "@/db/schema";
import {
  AUTHOR_FIELD_NAMES,
  authorFieldsFromRow,
  bookEditorReturnHref,
  parseAuthorForm,
} from "@/lib/author-editor";
import { diffFields } from "@/lib/changelog";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { and, eq, ne } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Result of an author action shown to the form.
 *
 * - `{ error }`: the action failed; the message is German and meant for the user.
 * - `{ success: true }`: the author was saved and the form stays open.
 * - `undefined`: the form's initial state before any result; the actions do not return it.
 */
export type AuthorEditorResult =
  | { error: string }
  | { success: true }
  | undefined;

/**
 * Checks that the current request comes from a logged-in community moderator.
 *
 * @returns the id of the logged-in user, or an error message if the user is
 *   not logged in or is not a community moderator
 */
async function requireCommunityMod(): Promise<
  { userId: string } | { error: string }
> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.session) {
    return { error: "Du musst eingeloggt sein, um Autoren zu bearbeiten." };
  }
  if (!(await isCommunityMod(session.user.id))) {
    return { error: "Nur Community-Mods können Autoren bearbeiten." };
  }
  return { userId: session.user.id };
}

/**
 * Checks whether an author with exactly this name already exists.
 *
 * The comparison is case-sensitive, like the name lookup in the book editor.
 *
 * @param name the name to look for, already trimmed by {@link parseAuthorForm}
 * @param exceptId id of an author to ignore, so that an author can keep its own
 *   name when it is saved again
 * @returns `true` if another author has this name
 */
async function nameIsTaken(name: string, exceptId?: number): Promise<boolean> {
  const existing = await db.query.author.findFirst({
    where:
      exceptId === undefined
        ? eq(author.name, name)
        : and(eq(author.name, name), ne(author.id, exceptId)),
    columns: { id: true },
  });
  return existing !== undefined;
}

/**
 * Creates a new author from the author form.
 *
 * Only community moderators may create authors. The new author has no
 * OpenLibrary key. The creation is recorded in the changelog (`edit_log`). Names must be unique, so an existing author is never
 * duplicated by accident.
 *
 * After a successful creation the moderator is redirected:
 * - to the `returnTo` address with `addAuthor=<id>` appended, if `returnTo` is
 *   a book editor address (see {@link isSafeReturnTo}). The book editor then
 *   restores its unsaved form and selects the new author.
 * - otherwise to the edit page of the new author.
 *
 * @param formData the submitted author fields (see {@link parseAuthorForm})
 *   and an optional `returnTo` field with the book editor address to return to
 * @returns an error message for the form if the user is not allowed to create
 *   authors, the input is invalid, or the name is already taken. On success the
 *   action does not return, because it redirects.
 */
export async function createAuthor(
  formData: FormData,
): Promise<AuthorEditorResult> {
  const access = await requireCommunityMod();
  if ("error" in access) return access;

  const parsed = parseAuthorForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  if (await nameIsTaken(parsed.fields.name)) {
    return { error: "Es gibt bereits einen Autor mit diesem Namen." };
  }

  const createdId = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(author)
      .values(parsed.fields)
      .returning({ id: author.id });
    await tx.insert(editLog).values({
      authorId: row.id,
      userId: access.userId,
      changes: diffFields(null, parsed.fields, AUTHOR_FIELD_NAMES),
    });
    return row.id;
  });

  // Created from a book editor: go back there, so the new author can be picked.
  const returnTo = formData.get("returnTo")?.toString() ?? "";
  const backHref = bookEditorReturnHref(returnTo, createdId);
  if (backHref) redirect(backHref);

  redirect(`/author/${createdId}/edit`);
}

/**
 * Saves all editable metadata of an existing author.
 *
 * Only community moderators may edit authors. The name, aliases, biography and
 * the birth and death dates are replaced with the submitted values. The
 * OpenLibrary key is not part of the form and is never changed here. Every save
 * that changes something is recorded in the changelog (`edit_log`).
 *
 * @param authorId id of the author to save
 * @param formData the submitted author fields (see {@link parseAuthorForm})
 * @returns `{ success: true }` if the author was saved, or an error message if
 *   the user is not allowed to edit, the input is invalid, the name is taken by
 *   another author, or no author with this id exists
 */
export async function updateAuthor(
  authorId: number,
  formData: FormData,
): Promise<AuthorEditorResult> {
  const access = await requireCommunityMod();
  if ("error" in access) return access;

  const parsed = parseAuthorForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  if (await nameIsTaken(parsed.fields.name, authorId)) {
    return { error: "Es gibt bereits einen Autor mit diesem Namen." };
  }

  let found = true;
  await db.transaction(async (tx) => {
    const existing = await tx.query.author.findFirst({
      where: eq(author.id, authorId),
    });
    if (!existing) {
      found = false;
      return;
    }

    const changes = diffFields(
      authorFieldsFromRow(existing),
      parsed.fields,
      AUTHOR_FIELD_NAMES,
    );
    if (Object.keys(changes).length === 0) return;

    await tx.update(author).set(parsed.fields).where(eq(author.id, authorId));
    await tx.insert(editLog).values({
      authorId,
      userId: access.userId,
      changes,
    });
  });

  if (!found) {
    return { error: "Autor nicht gefunden." };
  }

  return { success: true };
}
