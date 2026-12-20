"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { BookOpen, Plus, Search, Loader } from "lucide-react";
import {
  addToBookshelf,
  searchBookByISBN,
} from "../../../lib/actions/bookshelf";
import { ReadingStatus, readingStatusLabels } from "@/db/schema";

/** A book found by ISBN, shown before it is added to the shelf. */
type BookPreview = {
  id: number;
  title: string;
  cover: string | null;
};

/**
 * "Buch hinzufügen" dialog on the shelf page: looks up a book by ISBN, lets the
 * user pick a reading status, and adds it. Offers to create the book when the
 * ISBN is unknown.
 */
export function AddBookModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isbn, setISBN] = useState("");
  const [preview, setPreview] = useState<BookPreview | null>(null);
  const [status, setStatus] = useState<ReadingStatus>("want_to_read");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  function handleOpenChange(value: boolean) {
    setOpen(value);

    if (!value) {
      setISBN("");
      setPreview(null);
      setStatus("want_to_read");
      setError(null);
      setNotFound(false);
    }
  }

  async function handleSearch() {
    setLoading(true);
    setError(null);
    setNotFound(false);
    setPreview(null);

    const result = await searchBookByISBN(isbn);

    if (result.success) {
      setPreview({
        id: result.data.id,
        title: result.data.title,
        cover: result.data.coverMediumUrl,
      });
    } else {
      setError(result.error);
      setNotFound(result.error === "Buch nicht gefunden");
    }

    setLoading(false);
  }

  async function handleAdd() {
    if (!preview) return;
    setLoading(true);

    const result = await addToBookshelf(preview.id, status);

    if (result.success) {
      handleOpenChange(false);
      router.refresh();
    } else {
      setError(result.error ?? "Fehler beim Hinzufügen");
    }

    setLoading(false);
  }

  const coverUrl = preview?.cover ?? null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus />
          Buch hinzufügen
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Buch hinzufügen</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-5 py-5">
          <div className="flex gap-2">
            <Input
              placeholder="ISBN eingeben (z. B. 9780261102217)"
              value={isbn}
              onChange={(e) => setISBN(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={handleSearch}
              disabled={loading || !isbn}
            >
              <Search />
            </Button>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          {notFound && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-muted-foreground">
                Zu dieser ISBN gibt es noch kein Buch in Papernest. Du kannst es
                selbst anlegen.
              </p>
              <Button asChild variant="outline" className="self-start">
                <Link
                  href={`/book/new?isbn=${encodeURIComponent(isbn.replace(/[-\s]/g, ""))}`}
                  onClick={() => handleOpenChange(false)}
                >
                  Buch neu anlegen
                </Link>
              </Button>
            </div>
          )}
          {loading && (
            <div className="flex gap-2">
              <Loader
                size={15}
                className="animate-spin text-muted-foreground"
              />
              <p className="text-xs text-muted-foreground">
                Suche nach dem Buch...
              </p>
            </div>
          )}
          {preview && (
            <div className="flex gap-4">
              <div className="relative h-24 w-16 shrink-0 overflow-hidden bg-muted">
                {coverUrl ? (
                  <Image
                    src={coverUrl}
                    alt={preview.title}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                    <BookOpen />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">{preview.title}</p>
                <div className="flex flex-wrap gap-1">
                  {readingStatusLabels.map((entry) => (
                    <button
                      key={entry.id}
                      onClick={() => setStatus(entry.id)}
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
                </div>
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Abbrechen
          </Button>
          <Button onClick={handleAdd} disabled={!preview || loading}>
            <Plus />
            Hinzufügen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
