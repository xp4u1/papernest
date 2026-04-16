"use client";

import { LogOutIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";

export default function LogoutMenuItem() {
  const router = useRouter();

  const signoutHandler = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/login");
          router.refresh();
        },
      },
    });
  };

  return (
    <DropdownMenuItem variant="destructive" onClick={signoutHandler}>
      <LogOutIcon />
      Abmelden
    </DropdownMenuItem>
  );
}
