"use server";

import { db } from "@/db";
import { book, post, review } from "@/db/schema";
import { createForumActivity } from "@/lib/activity";
import { auth } from "@/lib/auth";
import { parseRating } from "@/lib/reviews";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addXp, XP_REWARDS } from "@/lib/xp";

/**
 * Creates a review: a forum post about a book plus its review row (rating and spoiler flag).
 *
 * Invalid input returns an error message for the form instead of failing silently.
 *
 * @param formData - Fields `title`, `content`, `book` (the book id), `rating`
 *   (1 to 5) and optionally `spoiler` (a checkbox).
 * @returns An error message if the review could not be created; on success the action redirects.
 */
export type CreateReviewResult = { error: string } | undefined;

export async function createReview(
  formData: FormData,
): Promise<CreateReviewResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return {
      error: "Du musst eingeloggt sein, um eine Rezension zu schreiben.",
    };
  }

  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const bookId = Number.parseInt(formData.get("book")?.toString() ?? "", 10);
  const rating = parseRating(formData.get("rating")?.toString());
  const hasSpoiler = formData.get("spoiler") === "on";

  if (!title) {
    return { error: "Bitte gib einen Titel ein." };
  }

  if (!content) {
    return { error: "Bitte gib einen Rezensionstext ein." };
  }

  if (rating === null) {
    return { error: "Bitte wähle eine Bewertung von 1 bis 5 Sternen." };
  }

  if (!Number.isFinite(bookId)) {
    return { error: "Die Rezension gehört zu keinem gültigen Buch." };
  }

  const [existingBook] = await db
    .select({ id: book.id })
    .from(book)
    .where(eq(book.id, bookId))
    .limit(1);

  if (!existingBook) {
    return { error: "Das Buch konnte nicht gefunden werden." };
  }

  const createdPostId = await db.transaction(async (tx) => {
    const [createdPost] = await tx
      .insert(post)
      .values({
        title,
        content,
        userId: session.user.id,
        bookId: existingBook.id,
      })
      .returning({ id: post.id });

    await tx.insert(review).values({
      postId: createdPost.id,
      rating,
      hasSpoiler,
    });

    return createdPost.id;
  });

  await createForumActivity(session.user.id, createdPostId, "post");

  await addXp(session.user.id, XP_REWARDS.forumPost);

  redirect(`/forum/review/${createdPostId}`);
}
