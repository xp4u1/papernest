"use server";

import { db } from "@/db";
import { post } from "@/db/schema";
import { createForumActivity } from "@/lib/activity";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addXp, XP_REWARDS } from "@/lib/xp";

/** Returned to the form when creating a post fails; on success the action redirects. */
export type CreatePostResult = { error: string } | undefined;

/**
 * Creates a forum post for the logged-in user, optionally linked to a book, and
 * grants forum-post XP.
 *
 * @param formData - Fields `title` and `content` (both required), and optionally `book` (a book id).
 * @returns An error message for the form; on success the action redirects to the new post.
 */
export async function createPost(
  formData: FormData,
): Promise<CreatePostResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return {
      error: "Du musst eingeloggt sein, um einen Beitrag zu erstellen.",
    };
  }

  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const bookIdValue = formData.get("book")?.toString().trim();
  const parsedBookId = Number.parseInt(bookIdValue ?? "", 10);

  if (!title) {
    return { error: "Bitte gib einen Titel ein." };
  }

  if (!content) {
    return { error: "Bitte gib einen Beitragstext ein." };
  }

  const values = {
    title,
    content,
    userId: session.user.id,
    ...(Number.isFinite(parsedBookId) ? { bookId: parsedBookId } : {}),
  };

  const [createdPost] = await db
    .insert(post)
    .values(values)
    .returning({ id: post.id });

  if (!createdPost) {
    return { error: "Der Beitrag konnte nicht gespeichert werden." };
  }

  await createForumActivity(session.user.id, createdPost.id, "post");

  await addXp(session.user.id, XP_REWARDS.forumPost);

  redirect(`/forum/${createdPost.id}`);
}
