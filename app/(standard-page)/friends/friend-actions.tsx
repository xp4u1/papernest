"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { acceptFriendRequest, removeFriend } from "@/lib/actions/friends";

/**
 * Buttons for one friendship row: optionally "Annehmen", and a remove button
 * (labelled by `removeLabel`, e.g. "Ablehnen" or "Entfernen") that asks for
 * confirmation first.
 *
 * @param canAccept - Shows the accept button; only for incoming requests.
 * @param removeLabel - Text of the remove button.
 */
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
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: (id: number) => Promise<{ success: boolean }>) {
    setLoading(true);
    setError(null);
    const result = await action(friendshipId);
    setLoading(false);
    if (!result.success) {
      setError("Aktion fehlgeschlagen");
      return;
    }
    setShowConfirm(false);
    router.refresh();
  }

  return (
    <div className="flex gap-2">
      {canAccept && (
        <Button size="sm" onClick={() => run(acceptFriendRequest)}>
          Annehmen
        </Button>
      )}
      <Button
        size="sm"
        variant="outline"
        disabled={loading}
        onClick={() => setShowConfirm(true)}
      >
        {removeLabel}
      </Button>

      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bist du dir sicher?</DialogTitle>
          </DialogHeader>

          <p>
            Wenn du die Freundschaft beendest, kann das{" "}
            <b>nicht mehr rückgängig</b> gemacht werden.
          </p>
          {error && <p className="text-xs text-destructive">{error}</p>}

          <DialogFooter>
            <Button
              variant="outline"
              disabled={loading}
              onClick={() => setShowConfirm(false)}
            >
              Abbrechen
            </Button>
            <Button
              variant="destructive"
              disabled={loading}
              onClick={() => run(removeFriend)}
            >
              Freundschaft beenden
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
