"use server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { friendship } from "@/db/schema";
import { and, eq, or } from "drizzle-orm";
import { headers } from "next/headers";
import { addXp, XP_REWARDS } from "@/lib/xp";

/**
 * Sends a friend request to the user with this username. If the other user has
 * already sent a request to the caller, it is accepted instead.
 *
 * @param username the username of the user to befriend (surrounding spaces are ignored)
 * @returns `{ success: true }`, or `{ success: false, error }` with a German message
 */
export async function addFriend(username: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const userId = session.user.id;

  const target = await db.query.user.findFirst({
    where: (fields) => eq(fields.username, username.trim()),
    columns: { id: true },
  });
  if (!target) return { success: false, error: "Nutzer nicht gefunden" };
  if (target.id === userId) {
    return {
      success: false,
      error: "Du kannst dich nicht selbst hinzufügen",
    };
  }

  // shortcut: reverse-direction duplicates are checked here, not in the DB; upgrade if races matter
  const existing = await db.query.friendship.findFirst({
    where: (fields) =>
      or(
        and(eq(fields.requesterId, userId), eq(fields.addresseeId, target.id)),
        and(eq(fields.requesterId, target.id), eq(fields.addresseeId, userId)),
      ),
  });

  if (existing) {
    if (existing.status === "pending" && existing.addresseeId === userId) {
      await db
        .update(friendship)
        .set({ status: "accepted" })
        .where(eq(friendship.id, existing.id));
      return { success: true };
    }
    return {
      success: false,
      error:
        existing.status === "accepted"
          ? "Ihr seid bereits befreundet"
          : "Anfrage wurde bereits gesendet",
    };
  }

  await db
    .insert(friendship)
    .values({ requesterId: userId, addresseeId: target.id });

  return { success: true };
}

/**
 * Accepts a pending friend request addressed to the logged-in user and grants
 * the friendship XP to both users.
 *
 * @param friendshipId id of the friendship row
 * @returns `{ success: true }`, or an error if not logged in or no such pending request exists
 */
export async function acceptFriendRequest(friendshipId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const updated = await db
    .update(friendship)
    .set({ status: "accepted" })
    .where(
      and(
        eq(friendship.id, friendshipId),
        eq(friendship.addresseeId, session.user.id),
        eq(friendship.status, "pending"),
      ),
    )
    .returning({ id: friendship.id, requesterId: friendship.requesterId });

  if (updated.length === 0) {
    return { success: false, error: "Anfrage nicht gefunden" };
  }

  await addXp(session.user.id, XP_REWARDS.friendAccepted);
  await addXp(updated[0].requesterId, XP_REWARDS.friendAccepted);

  return { success: true };
}

/**
 * Deletes a friendship or a pending request. Either side may do this.
 *
 * @param friendshipId id of the friendship row
 * @returns `{ success: true }`, or an error if not logged in or the row is not one of the user's
 */
export async function removeFriend(friendshipId: number) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  const userId = session.user.id;

  const deleted = await db
    .delete(friendship)
    .where(
      and(
        eq(friendship.id, friendshipId),
        or(
          eq(friendship.requesterId, userId),
          eq(friendship.addresseeId, userId),
        ),
      ),
    )
    .returning({ id: friendship.id });

  if (deleted.length === 0) {
    return { success: false, error: "Eintrag nicht gefunden" };
  }
  return { success: true };
}
