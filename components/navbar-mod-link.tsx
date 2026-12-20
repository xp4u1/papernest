import { auth } from "@/lib/auth";
import { isCommunityMod } from "@/lib/community-mod";
import { headers } from "next/headers";
import Link from "next/link";

/**
 * Navbar link to the moderation feed. Renders nothing unless the current user
 * is a community moderator.
 */
export default async function NavbarModLink() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || !(await isCommunityMod(session.user.id))) {
    return null;
  }
  return <Link href="/moderation">Moderation</Link>;
}
