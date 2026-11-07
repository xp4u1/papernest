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
import Link from "next/link";
import { BookCheck } from "lucide-react";

type BookWithProgress = Book & {
  entryId: number;
  currentPage: number;
  owned: boolean;
};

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
              <span className="inline-flex items-center gap-2">
                <Link href={`/book/${book.id}`}>{book.title}</Link>
                {book.owned && (
                  <BookCheck
                    className="size-4 text-muted-foreground shrink-0"
                    aria-label="Im Besitz"
                  />
                )}
              </span>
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
            <TableCell className="text-center"></TableCell>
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
