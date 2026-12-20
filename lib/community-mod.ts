import { db } from "@/db";

/**
 * Checks whether a user is a community moderator, i.e. allowed to review and
 * revert community edits and to create events.
 *
 * The flag is read from the database on every call, so revoking it takes effect
 * immediately.
 *
 * @param userId - ID of the user to check.
 * @returns `true` if the user exists and has `communityMod` set.
 */
export async function isCommunityMod(userId: string): Promise<boolean> {
  const row = await db.query.user.findFirst({
    where: (fields, { eq }) => eq(fields.id, userId),
    columns: { communityMod: true },
  });
  return row?.communityMod === true;
}
