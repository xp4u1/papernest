"use server";

import { auth } from "@/lib/auth";
import { db } from "@/db";
import { user, type ProfileVisibility } from "@/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";

/** Allowed values for the profile visibility setting, checked before writing. */
const VALID_VISIBILITY: ProfileVisibility[] = ["public", "friends"];

/**
 * Server action that stores the logged-in user's profile visibility.
 *
 * Only the session owner's own row is updated, so a user cannot change
 * someone else's setting. Values outside `VALID_VISIBILITY` are rejected.
 *
 * @param visibility - The new setting: `"public"` or `"friends"`.
 * @returns `{ success: true }` on success, or `{ success: false, error }` with a
 *   German message if the user is not logged in or the value is invalid.
 */
export async function updateProfileVisibility(visibility: ProfileVisibility) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Nicht eingeloggt" };

  if (!VALID_VISIBILITY.includes(visibility)) {
    return { success: false, error: "Ungültige Einstellung" };
  }

  await db
    .update(user)
    .set({ profileVisibility: visibility })
    .where(eq(user.id, session.user.id));

  return { success: true };
}
