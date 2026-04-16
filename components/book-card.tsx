"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  RiMoreLine,
  RiBookOpenLine,
  RiCheckLine,
  RiBookmarkLine,
  RiDeleteBinLine,
} from "@remixicon/react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/badge";
import {
  updateReadingStatus,
  removeBookFromLibrary,
} from "@/lib/actions/library";

type ReadingStatus = "reading" | "completed" | "want_to_read";

type LibraryEntry = {
  id: number;
  status: ReadingStatus;
  book: {
    title: string;
    cover: string | null;
    authors: { author: { name: string } }[];
  };
};

export function BookCard({ entry }: { entry: LibraryEntry }) {
  const router = useRouter();

  async function handleStatusChange(status: ReadingStatus) {
    await updateReadingStatus(entry.id, status);
    router.refresh();
  }

  async function handleRemove() {
    await removeBookFromLibrary(entry.id);
    router.refresh();
  }

  const authorName =
    entry.book.authors.at(0)?.author.name ?? "Unbekannter Autor";
  const coverUrl = entry.book.cover
    ? `https://covers.openlibrary.org/b/id/${entry.book.cover}-M.jpg`
    : null;

  return (
    <div className="relative flex w-36 flex-col gap-2">
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-muted">
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={entry.book.title}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <RiBookOpenLine className="size-8" />
          </div>
        )}
        <div className="absolute top-1 right-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="bg-background/80 backdrop-blur-sm"
              >
                <RiMoreLine />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleStatusChange("reading")}>
                <RiBookOpenLine />
                Am Lesen
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("completed")}>
                <RiCheckLine />
                Gelesen
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleStatusChange("want_to_read")}
              >
                <RiBookmarkLine />
                Wunschliste
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={handleRemove}>
                <RiDeleteBinLine />
                Entfernen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="flex flex-col gap-0.5">
        <StatusBadge status={entry.status} />
        <p className="line-clamp-2 text-xs font-medium">{entry.book.title}</p>
        <p className="truncate text-xs text-muted-foreground">{authorName}</p>
      </div>
    </div>
  );
}
