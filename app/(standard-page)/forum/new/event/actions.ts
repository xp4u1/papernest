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

/** Returned to the form when creating an event fails; on success the action redirects. */
export type CreateEventResult = { error: string } | undefined;

/**
 * Creates an event: a forum post plus its event row and featured authors.
 *
 * Only community moderators may create events. Invalid input returns an error
 * message for the form instead of failing silently. Unknown author ids are
 * dropped instead of failing the insert.
 *
 * @param formData - Fields `title`, `content`, `location`, `startsAt` (a
 *   `datetime-local` value) and repeated `authorIds`.
 * @returns An error message if the event could not be created; on success the action redirects.
 */
export async function createEvent(
  formData: FormData,
): Promise<CreateEventResult> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return { error: "Du musst eingeloggt sein, um ein Event zu erstellen." };
  }

  if (!(await isCommunityMod(session.user.id))) {
    return { error: "Nur Community-Mods können Events erstellen." };
  }

  const title = formData.get("title")?.toString().trim();
  const content = formData.get("content")?.toString().trim();
  const location = formData.get("location")?.toString().trim();
  const startsAt = parseEventDate(formData.get("startsAt")?.toString());

  if (!title) {
    return { error: "Bitte gib einen Titel ein." };
  }

  if (!content) {
    return { error: "Bitte gib eine Beschreibung ein." };
  }

  if (!location) {
    return { error: "Bitte gib einen Ort ein." };
  }

  if (!startsAt) {
    return { error: "Bitte gib ein gültiges Datum und eine Uhrzeit an." };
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
