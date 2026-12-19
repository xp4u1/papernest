import { Book } from "@/db/schema";
import { ReadingProgressDrawer } from "./reading-progress-drawer";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MAX_RATING } from "@/lib/reviews";
import { Pencil, Star } from "lucide-react";
import Link from "next/link";

/** A book row of the table: the book plus the viewer's shelf entry and review, if any. */
type BookWithProgress = Book & {
  entryId: number;
  currentPage: number;
  review: { rating: number; postId: number } | null;
};

/**
 * Table of books on the shelf with progress, rating and format. Rating cells
 * link to the review, or offer to write one if none exists.
 */
export default function BookTable({ books }: { books: BookWithProgress[] }) {
  return (
    <Table className="bg-card text-card-foreground border table-fixed">
      <colgroup>
        <col className="w-[55%]" />
        <col className="w-[15%]" />
        <col className="w-[15%]" />
        <col className="w-[15%]" />
      </colgroup>
      <TableHeader>
        <TableRow>
          <TableHead>Titel</TableHead>
          <TableHead className="text-center">Fortschritt</TableHead>
          <TableHead className="text-center">Bewertung</TableHead>
          <TableHead className="text-center">Typ</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {books.map((book) => (
          <TableRow key={book.id}>
            <TableCell>
              <Link href={`/book/${book.id}`}>{book.title}</Link>
            </TableCell>
            <TableCell className="group">
              <span className="inline-flex items-center justify-center w-full gap-1">
                <span>
                  {book.currentPage} / {book.pages ?? "?"}
                </span>
                <ReadingProgressDrawer
                  entryId={book.entryId}
                  currentPage={book.currentPage}
                  totalPages={book.pages}
                />
              </span>
            </TableCell>
            <TableCell className="group">
              {book.review ? (
                <Link
                  href={`/forum/review/${book.review.postId}`}
                  aria-label={`Bewertung: ${book.review.rating} von ${MAX_RATING} Sternen, Rezension öffnen`}
                  className="inline-flex w-full items-center justify-center gap-0.5"
                >
                  {Array.from({ length: MAX_RATING }, (_, index) => (
                    <Star
                      key={index}
                      aria-hidden
                      className={
                        index < book.review!.rating
                          ? "size-3.5 fill-primary text-primary"
                          : "size-3.5 text-muted-foreground"
                      }
                    />
                  ))}
                </Link>
              ) : (
                <span className="inline-flex items-center justify-center w-full">
                  <Link
                    href={`/forum/new/review?book=${book.id}`}
                    aria-label="Rezension schreiben"
                    className="invisible group-hover:visible cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                  </Link>
                </span>
              )}
            </TableCell>
            <TableCell className="text-center">{book.physicalFormat}</TableCell>
          </TableRow>
        ))}

        {books.length == 0 && (
          <TableRow className="p-3">
            <TableCell colSpan={4} className="text-center p-4">
              Keine Einträge
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
