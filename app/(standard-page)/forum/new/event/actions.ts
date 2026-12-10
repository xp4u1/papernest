"use server";

import { db } from "@/db";
import { author, event, eventAuthor, post } from "@/db/schema";
import { createForumActivity } from "@/lib/activity";
import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { parseAuthorIds, parseEventDate } from "@/lib/events";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { inArray } from "drizzle-orm";
import { addXp, XP_REWARDS } from "@/lib/xp";

/**
 * Creates an event: a forum post plus its event row and featured authors.
 *
 * Only community moderators may create events. Invalid input (missing fields, an
 * unreadable date, or no existing author ids) is ignored, as with forum posts.
 * Unknown author ids are dropped instead of failing the insert.
 *
 * @param formData - Fields `title`, `content`, `location`, `startsAt` (a
 *   `datetime-local` value) and repeated `authorIds`.
 */
export async function createEvent(formData: FormData) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session || !(await isCommunityMod(session.user.id))) {
    return;
  }

  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const location = formData.get("location")?.toString().trim();
  const startsAt = parseEventDate(formData.get("startsAt")?.toString());

  if (!title || !content || !location || !startsAt) {
    return;
  }

  const requestedAuthorIds = parseAuthorIds(formData.getAll("authorIds"));

  const createdPostId = await db.transaction(async (tx) => {
    const existingAuthors = requestedAuthorIds.length
      ? await tx
          .select({ id: author.id })
          .from(author)
          .where(inArray(author.id, requestedAuthorIds))
      : [];

    const [createdPost] = await tx
      .insert(post)
      .values({ title, content, userId: session.user.id })
      .returning({ id: post.id });

    const [createdEvent] = await tx
      .insert(event)
      .values({ postId: createdPost.id, location, startsAt })
      .returning({ id: event.id });

    if (existingAuthors.length > 0) {
      await tx.insert(eventAuthor).values(
        existingAuthors.map((row) => ({
          eventId: createdEvent.id,
          authorId: row.id,
        })),
      );
    }

    return createdPost.id;
  });

  await createForumActivity(session.user.id, createdPostId, "post");

  await addXp(session.user.id, XP_REWARDS.forumPost);

  redirect(`/forum/event/${createdPostId}`);
}
