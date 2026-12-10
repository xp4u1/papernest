"use server";

import { db } from "@/db";
import { post, review } from "@/db/schema";
import { auth } from "@/lib/auth";
import { parseReviewFields } from "@/lib/reviews";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

/** Result of updating a review; on success the action redirects to the review page. */
export type UpdateReviewResult = { error: string } | undefined;

/**
 * Saves an edited review: the post's title and body, and the review's rating and spoiler flag.
 *
 * Only the author may edit. The book cannot be changed. The lookup is filtered
 * by the session's user id, so other users' reviews are reported as not found.
 *
 * @param postId - The id of the forum post backing the review bound by the page.
 * @param formData - Fields `title`, `content`, `rating` (1 to 5) and optionally `spoiler`.
 * @returns An error message for the form; on success the action redirects.
 */
export async function updateReview(
  postId: number,
  formData: FormData,
): Promise<UpdateReviewResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return {
      error: "Du musst eingeloggt sein, um eine Rezension zu bearbeiten.",
    };
  }

  const fields = parseReviewFields(formData);
  if ("error" in fields) {
    return fields;
  }

  const [ownReview] = await db
    .select({ id: review.id })
    .from(review)
    .where(and(eq(review.postId, postId), eq(review.userId, session.user.id)))
    .limit(1);

  if (!ownReview) {
    return { error: "Rezension nicht gefunden." };
  }

  await db.transaction(async (tx) => {
    await tx
      .update(post)
      .set({ title: fields.title, content: fields.content })
      .where(eq(post.id, postId));

    await tx
      .update(review)
      .set({ rating: fields.rating, hasSpoiler: fields.hasSpoiler })
      .where(eq(review.id, ownReview.id));
  });

  redirect(`/forum/review/${postId}`);
}
