"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { acceptFriendRequest, removeFriend } from "@/lib/actions/friends";

export function FriendActions({
  friendshipId,
  canAccept,
  removeLabel,
}: {
  friendshipId: number;
  canAccept?: boolean;
  removeLabel: string;
}) {
  const router = useRouter();

  async function run(action: (id: number) => Promise<unknown>) {
    await action(friendshipId);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      {canAccept && (
        <Button size="sm" onClick={() => run(acceptFriendRequest)}>
          Annehmen
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => run(removeFriend)}>
        {removeLabel}
      </Button>
    </div>
  );
}
