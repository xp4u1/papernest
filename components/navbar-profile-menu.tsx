"use client";

import { useState } from "react";
import Link from "next/link";
import { SettingsIcon, UsersIcon } from "lucide-react";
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
import LogoutMenuItem from "@/components/logout-menu-item";
import { SettingsSheet } from "@/components/settings-sheet";
import type { ProfileVisibility } from "@/db/schema";

/**
 * Avatar dropdown of the navbar: friends (with the pending-request count),
 * settings and logout. Settings open in a sheet that starts from the given values.
 */
export default function NavbarProfileMenu({
  image,
  initial,
  pendingCount,
  profileVisibility,
  hideSpoilers,
}: {
  image: string | null;
  initial: string;
  pendingCount: number;
  profileVisibility: ProfileVisibility;
  hideSpoilers: boolean;
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Profil-Menü"
          className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar>
            <AvatarImage src={image ?? undefined} alt=""></AvatarImage>
            <AvatarFallback>{initial}</AvatarFallback>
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
          <DropdownMenuItem onSelect={() => setSettingsOpen(true)}>
            <SettingsIcon />
            Einstellungen
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <LogoutMenuItem />
        </DropdownMenuContent>
      </DropdownMenu>

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        initialVisibility={profileVisibility}
        initialHideSpoilers={hideSpoilers}
      />
    </>
  );
}
