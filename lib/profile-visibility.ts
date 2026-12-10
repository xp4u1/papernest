import { db } from "@/db";
import { and, eq, or } from "drizzle-orm";

/**
 * Checks whether two users are friends.
 *
 * Only friendships with status `accepted` count; pending requests do not.
 * The check is symmetric, so the order of `userA` and `userB` does not matter.
 *
 * @param userA - ID of the first user.
 * @param userB - ID of the second user.
 * @returns `true` if an accepted friendship exists between the two users.
 */
export async function areFriends(
  userA: string,
  userB: string,
): Promise<boolean> {
  const row = await db.query.friendship.findFirst({
    where: (fields) =>
      and(
        eq(fields.status, "accepted"),
        or(
          and(eq(fields.requesterId, userA), eq(fields.addresseeId, userB)),
          and(eq(fields.requesterId, userB), eq(fields.addresseeId, userA)),
        ),
      ),
    columns: { id: true },
  });
  return row !== undefined;
}
