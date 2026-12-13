/**
 * Pure, client-safe rules for profile visibility.
 *
 * Kept separate from `profile-visibility.ts` because that module imports the
 * database; client components must only import from here.
 */
import type { ProfileVisibility } from "@/db/schema";

/**
 * Options shown in the settings sheet for choosing who may view a profile.
 *
 * Each entry pairs a stored `ProfileVisibility` value with the German label
 * and explanation shown to the user. The order here is the order in the UI.
 */
export const PROFILE_VISIBILITY_OPTIONS: {
  value: ProfileVisibility;
  label: string;
  description: string;
}[] = [
  {
    value: "public",
    label: "Öffentlich",
    description:
      "Jeder kann dein Profil, dein Regal und deinen Fortschritt sehen.",
  },
  {
    value: "friends",
    label: "Nur Freunde",
    description:
      "Nur deine bestätigten Freunde sehen dein Regal und deinen Fortschritt.",
  },
];

/**
 * Decides whether a viewer may see a user's library and reading progress.
 *
 * This is a pure function so the rule can be unit-tested without a database.
 * It does not check the viewer's session; callers must compute `isOwner` and
 * `isFriend` beforehand.
 *
 * @param params.visibility - The profile owner's setting.
 * @param params.isOwner - True if the viewer is the profile owner.
 * @param params.isFriend - True if the viewer has an accepted friendship with the owner.
 * @returns `true` if the profile content may be shown to the viewer.
 */
export function canViewProfile({
  visibility,
  isOwner,
  isFriend,
}: {
  visibility: ProfileVisibility;
  isOwner: boolean;
  isFriend: boolean;
}): boolean {
  return visibility === "public" || isOwner || isFriend;
}
