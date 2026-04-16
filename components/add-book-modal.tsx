"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { RiAddLine, RiSearchLine, RiBookOpenLine } from "@remixicon/react";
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
import { StatusBadge } from "@/components/ui/badge";
import { searchBookByISBN, addBookToLibrary } from "@/lib/actions/library";

type ReadingStatus = "reading" | "completed" | "want_to_read";

type BookPreview = {
  id: number;
  title: string;
  cover: string | null;
};

const STATUS_OPTIONS: { value: ReadingStatus; label: string }[] = [
  { value: "reading", label: "Am Lesen" },
  { value: "completed", label: "Gelesen" },
  { value: "want_to_read", label: "Wunschliste" },
];

export function AddBookModal() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [isbn, setIsbn] = React.useState("");
  const [preview, setPreview] = React.useState<BookPreview | null>(null);
  const [status, setStatus] = React.useState<ReadingStatus>("want_to_read");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function handleOpenChange(value: boolean) {
    setOpen(value);
    if (!value) {
      setIsbn("");
      setPreview(null);
      setStatus("want_to_read");
      setError(null);
    }
  }

  async function handleSearch() {
    setLoading(true);
    setError(null);
    setPreview(null);
    const result = await searchBookByISBN(isbn);
    if (result.success) {
      setPreview({
        id: result.data.id,
        title: result.data.title,
        cover: result.data.cover ?? null,
      });
    } else {
      setError(result.error);
    }
    setLoading(false);
  }

  async function handleAdd() {
    if (!preview) return;
    setLoading(true);
    const result = await addBookToLibrary(preview.id, status);
    if (result.success) {
      handleOpenChange(false);
      router.refresh();
    } else {
      setError(result.error ?? "Fehler beim Hinzufügen");
    }
    setLoading(false);
  }

  const coverUrl = preview?.cover
    ? `https://covers.openlibrary.org/b/id/${preview.cover}-M.jpg`
    : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <RiAddLine />
          Buch hinzufügen
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Buch hinzufügen</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-4">
          <div className="flex gap-2">
            <Input
              placeholder="ISBN eingeben (z.B. 9780261102217)"
              value={isbn}
              onChange={(e) => setIsbn(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            />
            <Button
              variant="outline"
              size="icon"
              onClick={handleSearch}
              disabled={loading || !isbn}
            >
              <RiSearchLine />
            </Button>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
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
                    <RiBookOpenLine className="size-6" />
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">{preview.title}</p>
                <div className="flex flex-wrap gap-1">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setStatus(opt.value)}
                      className={`focus:outline-none transition-opacity ${
                        status === opt.value
                          ? "opacity-100"
                          : "opacity-40 hover:opacity-70"
                      }`}
                    >
                      <StatusBadge status={opt.value} />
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
            <RiAddLine />
            Hinzufügen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
