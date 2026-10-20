import { SettingsIcon, UsersIcon } from "lucide-react";
import { headers } from "next/headers";
import Link from "next/link";
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { friendship } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import LogoutMenuItem from "@/components/logout-menu-item";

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

  const pendingCount = await db.$count(
    friendship,
    and(
      eq(friendship.addresseeId, session.user.id),
      eq(friendship.status, "pending"),
    ),
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Avatar>
          <AvatarImage src={session.user.image!}></AvatarImage>
          <AvatarFallback>
            {session.user.name.at(0)?.toUpperCase()}
          </AvatarFallback>
          {pendingCount > 0 && <AvatarBadge />}
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href="/friends">
            <UsersIcon />
            Freunde
            {pendingCount > 0 && (
              <span className="font-bold">+{pendingCount}</span>
            )}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem>
          <SettingsIcon />
          Einstellungen
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <LogoutMenuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
