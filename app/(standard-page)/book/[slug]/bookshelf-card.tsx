"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  BookshelfEntry,
  ReadingStatus,
  readingStatusLabels,
} from "@/db/schema";
import {
  addToBookshelf,
  removeFromBookshelf,
  updateReadingStatus,
} from "@/lib/actions/bookshelf";
import { relativeTimestamp } from "@/lib/utils";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** Formats a date in long German form, e.g. "03. Januar 2026". */
function renderDate(date: Date) {
  return date.toLocaleDateString("de-DE", {
    year: "numeric",
    month: "long",
    day: "2-digit",
  });
}

/**
 * Shelf panel on the book page. Without a shelf entry it offers to add the
 * book; with one it shows the status switch, removal with confirmation, and
 * the dates. Every action refreshes the page on success.
 *
 * @param bookId - The book the panel is for.
 * @param bookshelfEntry - The viewer's entry for this book, or `undefined` if none.
 */
export default function BookshelfCard({
  bookId,
  bookshelfEntry,
}: {
  bookId: number;
  bookshelfEntry: BookshelfEntry | undefined;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<ReadingStatus>(
    bookshelfEntry ? bookshelfEntry.status : "want_to_read",
  );
  const [showConfirm, setShowConfirm] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdd() {
    if (bookshelfEntry || isAdding) {
      return;
    }

    setError(null);
    setIsAdding(true);

    try {
      const result = await addToBookshelf(bookId, "want_to_read");

      if (!result.success) {
        setError(result.error ?? "Buch konnte nicht hinzugefügt werden");
        return;
      }

      router.refresh();
    } finally {
      setIsAdding(false);
    }
  }

  async function handleStatusChange(nextStatus: ReadingStatus) {
    if (!bookshelfEntry || isUpdating || nextStatus === status) {
      return;
    }

    setError(null);
    const previousStatus = status;
    setStatus(nextStatus);
    setIsUpdating(true);

    try {
      const result = await updateReadingStatus(bookshelfEntry.id, nextStatus);

      if (!result.success) {
        setStatus(previousStatus);
        setError(result.error ?? "Status konnte nicht aktualisiert werden");
      } else {
        router.refresh();
      }
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleRemove() {
    if (!bookshelfEntry || isRemoving) {
      return;
    }

    setError(null);
    setIsRemoving(true);

    try {
      const result = await removeFromBookshelf(bookshelfEntry.id);

      if (!result.success) {
        setError(result.error ?? "Buch konnte nicht entfernt werden");
        return;
      }

      setShowConfirm(false);
      router.refresh();
    } finally {
      setIsRemoving(false);
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        {!bookshelfEntry && (
          <>
            <p>Dieses Buch ist nicht in deinem Bücherregal</p>
            <Button disabled={isAdding} onClick={() => void handleAdd()}>
              Buch hinzufügen
            </Button>
            {error && <p className="text-xs text-destructive">{error}</p>}
          </>
        )}

        {bookshelfEntry && (
          <>
            <div className="flex flex-wrap gap-1">
              {readingStatusLabels.map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => void handleStatusChange(entry.id)}
                  disabled={isUpdating || isRemoving}
                  className={`focus:outline-none transition-opacity ${
                    status === entry.id
                      ? "opacity-100"
                      : "opacity-40 hover:opacity-70"
                  }`}
                >
                  <Badge
                    variant={status === entry.id ? "default" : "secondary"}
                  >
                    {entry.label}
                  </Badge>
                </button>
              ))}
              <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
                <DialogTrigger asChild>
                  <button
                    aria-label="Buch aus Bücherregal entfernen"
                    disabled={isUpdating || isRemoving}
                    className="focus:outline-none transition-opacity opacity-40 hover:opacity-70"
                  >
                    <Badge variant="secondary">
                      <Trash2 />
                    </Badge>
                  </button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Bist du dir sicher?</DialogTitle>
                  </DialogHeader>

                  <p>
                    Wenn du das Buch aus deinem Bücherregal entfernst, kann das{" "}
                    <b>nicht mehr rückgängig</b> gemacht werden.
                  </p>

                  <DialogFooter>
                    <Button
                      variant="outline"
                      disabled={isRemoving}
                      onClick={() => setShowConfirm(false)}
                    >
                      Abbrechen
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={isRemoving}
                      onClick={() => void handleRemove()}
                    >
                      Buch entfernen
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <div>
              <p className="text-muted-foreground">Zuerst hinzugefügt</p>
              <p>
                {renderDate(bookshelfEntry.createdAt)} (
                {relativeTimestamp(bookshelfEntry.createdAt)})
              </p>
            </div>

            <div>
              <p className="text-muted-foreground">Letztes Update</p>
              <p>
                {renderDate(bookshelfEntry.updatedAt)} (
                {relativeTimestamp(bookshelfEntry.updatedAt)})
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
