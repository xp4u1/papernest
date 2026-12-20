import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { friendship } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import NavbarProfileMenu from "@/components/navbar-profile-menu";

/**
 * Server component for the navbar's right side: a login button when signed
 * out, otherwise the profile menu with the pending friend-request count.
 */
export default async function NavbarProfileAvatar() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.session) {
    return (
      <Button asChild>
        <Link href="/login">Login</Link>
      </Button>
    );
  }

  const [pendingCount, me] = await Promise.all([
    db.$count(
      friendship,
      and(
        eq(friendship.addresseeId, session.user.id),
        eq(friendship.status, "pending"),
      ),
    ),
    db.query.user.findFirst({
      where: (fields) => eq(fields.id, session.user.id),
      columns: { profileVisibility: true, hideSpoilers: true },
    }),
  ]);

  return (
    <NavbarProfileMenu
      image={session.user.image ?? null}
      initial={session.user.name.at(0)?.toUpperCase() ?? ""}
      pendingCount={pendingCount}
      profileVisibility={me?.profileVisibility ?? "public"}
      hideSpoilers={me?.hideSpoilers ?? false}
    />
  );
}
