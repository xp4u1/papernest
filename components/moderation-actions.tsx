"use client";

import { Button } from "@/components/ui/button";
import { approveEdit, revertEdit } from "@/lib/actions/moderation";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/**
 * Approve and revert buttons of one feed entry. Buttons that do not apply
 * (already approved, reverted, or a creation) are hidden by the parent.
 */
export default function ModerationActions({
  editId,
  canApprove,
  canRevert,
}: {
  editId: number;
  canApprove: boolean;
  canRevert: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(
    action: (id: number) => Promise<{ error: string } | { success: true }>,
  ) {
    setError(null);
    startTransition(async () => {
      const result = await action(editId);
      if ("error" in result) {
        setError(result.error);
      } else {
        router.refresh();
      }
    });
  }

  if (!canApprove && !canRevert) return null;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        {canApprove && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => run(approveEdit)}
          >
            Freigeben
          </Button>
        )}
        {canRevert && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isPending}
            onClick={() => run(revertEdit)}
          >
            Zurücksetzen
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
